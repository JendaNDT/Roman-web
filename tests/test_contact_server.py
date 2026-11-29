import struct
import zlib
from io import BytesIO
import json
import socket
from http.client import HTTPConnection
from threading import Thread
from pathlib import Path
import unittest
from unittest.mock import patch

import contact_server as demo


BOUNDARY = b'MrkTestBoundary'
def png_chunk(kind, data):
    return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))


PNG = (b'\x89PNG\r\n\x1a\n' + png_chunk(b'IHDR', struct.pack('>IIBBBBB', 1, 1, 8, 0, 0, 0, 0))
       + png_chunk(b'IDAT', zlib.compress(b'\x00\x7f')) + png_chunk(b'IEND', b''))



def multipart(extra=(), **overrides):
    fields = {'name': 'Vzorčna stranka', 'phone': '+386 40 000 222',
              'email': 'test@example.test', 'details': 'Preskusna poplava.'}
    fields.update(overrides)
    parts = [(f'Content-Disposition: form-data; name="{name}"'.encode(), value.encode())
             for name, value in fields.items()] + list(extra)
    return b''.join(b'--' + BOUNDARY + b'\r\n' + headers + b'\r\n\r\n' + value + b'\r\n'
                    for headers, value in parts) + b'--' + BOUNDARY + b'--\r\n'


def attachment(filename, data, mime='application/octet-stream'):
    return (f'Content-Disposition: form-data; name="files"; filename="{filename}"\r\nContent-Type: {mime}'.encode(), data)


class DemoServerTest(unittest.TestCase):
    def setUp(self):
        demo.ATTEMPTS.clear()
        demo.RECENT.clear()
        self.clock = patch.object(demo.time, 'monotonic', return_value=10000)
        self.monotonic = self.clock.start()
        self.addCleanup(self.clock.stop)

    def request(self, body=None, request=1, **overrides):
        body = multipart() if body is None else body
        environ = {'REQUEST_METHOD': 'POST', 'PATH_INFO': '/api/enquiries', 'REMOTE_ADDR': '127.0.0.1',
                   'CONTENT_TYPE': 'multipart/form-data; boundary=' + BOUNDARY.decode(),
                   'CONTENT_LENGTH': str(len(body)), 'HTTP_X_MRK_ENQUIRY': '1',
                   'HTTP_X_MRK_REQUEST': f'{request:032x}', 'wsgi.input': BytesIO(body)}
        environ.update(overrides)
        status = []
        data = b''.join(demo.application(environ, lambda code, headers: status.append(int(code.split()[0]))))
        return status[0], json.loads(data)

    def test_a_second_tab_can_load_while_a_browser_connection_is_idle(self):
        with demo.make_server('127.0.0.1', 0, demo.application,
                              server_class=demo.LocalDemoServer, handler_class=demo.QuietHandler) as server:
            worker = Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                with socket.create_connection(server.server_address, timeout=2):
                    tab = HTTPConnection(*server.server_address, timeout=2)
                    try:
                        tab.request('HEAD', '/en/')
                        self.assertEqual(tab.getresponse().status, 200)
                    finally:
                        tab.close()
            finally:
                server.shutdown()
                worker.join()

    def test_form_and_same_request_are_checked_without_echoing_data(self):
        self.assertEqual(self.request(), (200, {'demo': True}))
        self.assertEqual(self.request(), (200, {'demo': True}))
        self.assertEqual(self.request(multipart(details='Changed text.'))[0], 409)
        self.assertEqual(len(demo.RECENT), 1)
        self.assertNotIn('Changed text', repr(demo.RECENT))

    def test_rejects_invalid_files_and_nested_multipart(self):
        for req, entry in enumerate([
            attachment('fake.pdf', b'%PDF-'),
            attachment('fake.jpg', b'\xff\xd8\xff\xd9'),
            attachment('fake.png', b'\x89PNG\r\n\x1a\n'),
            attachment('nested.pdf', (b'Content-Type: multipart/mixed; boundary=next\r\n\r\n--next\r\n' * 1200),
                       'multipart/mixed; boundary=next'),
        ], 1):
            with self.subTest(entry=entry[0]):
                self.assertEqual(self.request(multipart([entry]), request=req)[0], 400)

    def test_valid_jpg_png_and_pdf(self):
        header = b'%PDF-1.4\n1 0 obj\n<<>>\nendobj\n'
        pdf = header + b'xref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size 1 >>\nstartxref\n' + str(len(header)).encode() + b'\n%%EOF\n'
        jpg = next((Path(demo.ROOT) / 'src' / 'assets').glob('*.jpg')).read_bytes()
        body = multipart([attachment('work.jpg', jpg, 'image/jpeg'), attachment('tile.png', PNG, 'image/png'),
                          attachment('plan.pdf', pdf, 'application/pdf')])
        self.assertEqual(self.request(body), (200, {'demo': True}))

    def test_limit_and_replay_after_quota(self):
        for req in range(1, 9):
            self.assertEqual(self.request(request=req)[0], 200)
        self.assertEqual(self.request(request=9), (429, {'error': 'rateLimited'}))
        self.assertEqual(self.request(request=1)[0], 200)
        self.monotonic.return_value += 61
        self.assertEqual(self.request(request=9)[0], 200)

    def test_invalid_inputs_return_controlled_errors(self):
        self.assertEqual(self.request(multipart(phone='123'))[0], 400)
        self.assertEqual(self.request(multipart(email='invalid'))[0], 400)
        self.assertEqual(self.request(multipart()[:-6])[0], 400)
        self.assertEqual(self.request(CONTENT_LENGTH=str(demo.MAX_BODY + 1))[0], 413)
        self.assertEqual(self.request(HTTP_X_MRK_ENQUIRY='')[0], 403)
        self.assertEqual(self.request(REMOTE_ADDR='192.0.2.1')[0], 403)
        self.assertEqual(self.request(REQUEST_METHOD='GET')[0], 405)


if __name__ == '__main__':
    unittest.main()
