"""Loopback-only demonstration server. It never sends mail or stores enquiries."""

import argparse
from collections import deque
from email import policy
from email.parser import BytesHeaderParser
import hashlib
import json
from pathlib import Path
import re
from socketserver import ThreadingMixIn
from threading import Lock
import time
from wsgiref.simple_server import WSGIRequestHandler, WSGIServer, make_server
import zlib

ROOT = Path(__file__).resolve().parent
PREVIEW = 'Mr Keramika - mobilni uprava.html'
WEBSITE = 'Mr Keramika - web.html'
MAX_FILE = 10_000_000
MAX_TOTAL = 15_000_000
MAX_BODY = MAX_TOTAL + 192_000
FIELD_LIMITS = {'name': 120, 'phone': 64, 'email': 254, 'details': 10000}
RATE_WINDOW = 60
RATE_LIMIT = 8
REPLAY_WINDOW = 600
LOCK = Lock()
ATTEMPTS = deque()
RECENT = {}


class FormError(Exception):
    def __init__(self, code='submitFailed', status='400 Bad Request'):
        self.code = code
        self.status = status


def valid_png(data):
    if not data.startswith(b'\x89PNG\r\n\x1a\n'):
        return False
    pos, header, pixels = 8, False, False
    while pos + 12 <= len(data):
        length = int.from_bytes(data[pos:pos + 4], 'big')
        end = pos + 8 + length
        kind = data[pos + 4:pos + 8]
        if end + 4 > len(data) or not re.fullmatch(rb'[A-Za-z]{4}', kind):
            return False
        if zlib.crc32(memoryview(data)[pos + 4:end]) != int.from_bytes(data[end:end + 4], 'big'):
            return False
        if not header:
            if kind != b'IHDR' or length != 13 or not all(
                0 < int.from_bytes(data[n:n + 4], 'big') <= 2**31 - 1 for n in (16, 20)
            ):
                return False
            header = True
        elif kind == b'IDAT' and length:
            pixels = True
        elif kind == b'IEND':
            return pixels and length == 0 and end + 4 == len(data)
        elif kind == b'IHDR':
            return False
        pos = end + 4
    return False


def valid_jpeg(data):
    if not (data.startswith(b'\xff\xd8\xff') and data.endswith(b'\xff\xd9')):
        return False
    pos, frame = 2, False
    while pos + 4 < len(data):
        if data[pos] != 255:
            return False
        while pos < len(data) and data[pos] == 255:
            pos += 1
        if pos + 2 >= len(data):
            return False
        marker = data[pos]
        length = int.from_bytes(data[pos + 1:pos + 3], 'big')
        end = pos + 1 + length
        if length < 2 or end > len(data) - 2:
            return False
        if marker in {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF}:
            frame = length >= 8 and any(data[pos + 4:pos + 6]) and any(data[pos + 6:pos + 8])
        if marker == 0xDA:
            return frame and length >= 6 and end < len(data) - 2
        pos = end
    return False


def valid_pdf(data):
    if not re.match(rb'%PDF-\d\.\d[\r\n]', data):
        return False
    match = re.search(rb'startxref\s+(\d{1,8})\s+%%EOF\s*\Z', data[-2048:])
    if not match:
        return False
    offset = int(match[1])
    return 9 <= offset < len(data) and bool(re.match(rb'(?:xref\s+|\d+\s+\d+\s+obj\b)', data[offset:offset + 128]))


def read_form(content_type, body):
    if not isinstance(content_type, str) or len(content_type) > 256 or '\r' in content_type or '\n' in content_type:
        raise FormError()
    try:
        parser = BytesHeaderParser(policy=policy.default)
        header = parser.parsebytes(b'Content-Type: ' + content_type.encode('ascii') + b'\r\n\r\n')
        boundary = (header.get_boundary() or '').encode('ascii')
        if header.get_content_type() != 'multipart/form-data' or not re.fullmatch(rb"[A-Za-z0-9'()+_,./:=?\-]{1,70}", boundary):
            raise FormError()
        delimiter = re.compile(rb'(?:\A|\r\n)--' + re.escape(boundary) + rb'(--)?(?:\r\n|\Z)')
        marks = []
        for marker in delimiter.finditer(body):
            marks.append(marker)
            if len(marks) > len(FIELD_LIMITS) + 8 + 1:
                raise FormError('filesWrongType')
        if len(marks) < 2 or marks[0].start() != 0 or not marks[-1][1] or marks[-1].end() != len(body):
            raise FormError()

        fields, files, total = {}, [], 0
        for start, stop in zip(marks, marks[1:]):
            if start[1]:
                raise FormError()
            split = body.find(b'\r\n\r\n', start.end(), min(stop.start(), start.end() + 8196))
            if split < 0:
                raise FormError()
            headers = parser.parsebytes(body[start.end():split + 4])
            if (headers.defects or len(headers.get_all('Content-Disposition', [])) != 1 or
                    len(headers.get_all('Content-Type', [])) > 1 or headers['Content-Transfer-Encoding'] is not None or
                    headers.get_content_disposition() != 'form-data' or
                    headers.get_content_maintype() in ('multipart', 'message')):
                raise FormError()
            field = headers.get_param('name', header='Content-Disposition')
            filename = headers.get_filename()
            content = body[split + 4:stop.start()]
            if field != 'files':
                if field not in FIELD_LIMITS or field in fields or filename is not None:
                    raise FormError()
                if len(content) > 4 * FIELD_LIMITS[field]:
                    raise FormError()
                value = content.decode('utf-8').strip()
                if not value or len(value) > FIELD_LIMITS[field] or '\x00' in value:
                    raise FormError()
                fields[field] = value
                continue

            if not filename or len(files) >= 8 or len(filename) > 255 or any(ord(c) < 32 for c in filename):
                raise FormError('filesWrongType')
            if len(content) > MAX_FILE:
                raise FormError('filesTooLarge', '413 Payload Too Large')
            total += len(content)
            if total > MAX_TOTAL:
                raise FormError('filesTotalTooLarge', '413 Payload Too Large')
            ext = filename.lower().rsplit('.', 1)[-1]
            validate = {'jpg': valid_jpeg, 'jpeg': valid_jpeg, 'png': valid_png, 'pdf': valid_pdf}.get(ext)
            if validate is None or not validate(content):
                raise FormError('filesWrongType')
            files.append((filename, hashlib.sha256(content).hexdigest()))
    except (UnicodeError, ValueError, RecursionError):
        raise FormError() from None

    if set(fields) != set(FIELD_LIMITS):
        raise FormError()
    phone = re.sub(r'[\s().-]', '', fields['phone'])
    if not re.fullmatch(r'(?:\+|00)?[0-9]{7,15}', phone):
        raise FormError()
    if not re.fullmatch(r'[^@\s]+@[a-zA-Z0-9](?:[a-zA-Z0-9.\-]*[a-zA-Z0-9])?', fields['email']):
        raise FormError()
    return fields, files


def reply(start, status, data):
    payload = json.dumps(data).encode('utf-8')
    start(status, [('Content-Type', 'application/json; charset=utf-8'),
                   ('Content-Length', str(len(payload))), ('Cache-Control', 'no-store'),
                   ('X-Content-Type-Options', 'nosniff')])
    return [payload]


def validate_request(environ):
    if environ.get('HTTP_X_MRK_ENQUIRY') != '1':
        raise FormError(status='403 Forbidden')
    request_id = environ.get('HTTP_X_MRK_REQUEST', '')
    if not re.fullmatch(r'[0-9a-f]{32}', request_id):
        raise FormError()
    length = environ.get('CONTENT_LENGTH', '')
    if not re.fullmatch(r'[0-9]{1,9}', length):
        raise FormError()
    length = int(length)
    if length > MAX_BODY:
        raise FormError('filesTotalTooLarge', '413 Payload Too Large')

    # Count attempts before parsing, so malformed requests also use the local quota.
    now = time.monotonic()
    with LOCK:
        while ATTEMPTS and ATTEMPTS[0] <= now - RATE_WINDOW:
            ATTEMPTS.popleft()
        for key, (timestamp, _) in list(RECENT.items()):
            if timestamp <= now - REPLAY_WINDOW:
                del RECENT[key]
        if request_id not in RECENT:
            if len(ATTEMPTS) >= RATE_LIMIT:
                raise FormError('rateLimited', '429 Too Many Requests')
            ATTEMPTS.append(now)
    body = environ['wsgi.input'].read(length)
    if len(body) != length:
        raise FormError()
    fields, files = read_form(environ.get('CONTENT_TYPE', ''), body)
    fingerprint = hashlib.sha256(json.dumps([fields, files], sort_keys=True).encode()).digest()
    with LOCK:
        previous = RECENT.get(request_id)
        if previous and previous[1] != fingerprint:
            raise FormError(status='409 Conflict')
        if not previous:
            RECENT[request_id] = (now, fingerprint)


def application(environ, start_response):
    if environ.get('REMOTE_ADDR') not in ('127.0.0.1', '::1'):
        return reply(start_response, '403 Forbidden', {'error': 'submitFailed'})
    method, path = environ.get('REQUEST_METHOD'), environ.get('PATH_INFO')
    if path == '/api/enquiries':
        if method != 'POST':
            return reply(start_response, '405 Method Not Allowed', {'error': 'submitFailed'})
        try:
            validate_request(environ)
        except FormError as error:
            return reply(start_response, error.status, {'error': error.code})
        return reply(start_response, '200 OK', {'demo': True})

    filename = {'/': PREVIEW, '/sl/': WEBSITE, '/en/': WEBSITE}.get(path)
    if not filename or method not in ('GET', 'HEAD'):
        return reply(start_response, '404 Not Found', {'error': 'notFound'})
    try:
        contents = (ROOT / filename).read_bytes()
        contents = contents.replace(b"/* @demo-endpoint */ ''", b"'/api/enquiries'", 1)
    except OSError:
        return reply(start_response, '503 Service Unavailable', {'error': 'buildRequired'})
    start_response('200 OK', [('Content-Type', 'text/html; charset=utf-8'), ('Content-Length', str(len(contents))),
                              ('X-Robots-Tag', 'noindex, nofollow'), ('Cache-Control', 'no-store')])
    return [contents] if method == 'GET' else [b'']


class LocalDemoServer(ThreadingMixIn, WSGIServer):
    # A browser may open an idle connection before sending its request on another.
    daemon_threads = True


class QuietHandler(WSGIRequestHandler):
    timeout = 30

    def log_request(self, code='-', size='-'):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8000)
    args = parser.parse_args()
    with make_server('127.0.0.1', args.port, application, server_class=LocalDemoServer, handler_class=QuietHandler) as server:
        print(f'Demo only, no email: http://127.0.0.1:{server.server_port}/', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
