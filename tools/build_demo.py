"""Build both standalone previews from src/ and the bundled local assets."""

import argparse
import base64
from collections import Counter
import gzip
import hashlib
from io import BytesIO
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'src'
ARTIFACTS = {'preview': 'Mr Keramika - mobilni uprava.html', 'public': 'Mr Keramika - web.html'}
PAGES = {'web', 'admin', 'map'}


def pack(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\u002F')


def template(name, public):
    html = (SOURCE / (name + '.html')).read_text(encoding='utf-8')
    if name == 'web':
        for name_css in ('web-fonts', 'web-layout'):
            marker = f'<!-- @stylesheet:{name_css} -->'
            assert html.count(marker) == 1, marker
            css = (SOURCE / f'{name_css}.css').read_text(encoding='utf-8')
            html = html.replace(marker, f'<style>{css}</style>')
    if '/* @demo-model */' in html:
        model = (SOURCE / 'demo-model.js').read_text(encoding='utf-8')
        defaults = json.loads((SOURCE / 'defaults.json').read_text(encoding='utf-8'))
        html = html.replace('/* @demo-model */', model.replace('/* @defaults */ {}', pack(defaults)))
    return html.replace('/* @public-only */ false', 'true' if public else 'false')


def read_recipe(name):
    return json.loads((SOURCE / (name + '.bundle.json')).read_text(encoding='utf-8'))


def encode_asset(raw, compressed):
    if compressed:
        output = BytesIO()
        with gzip.GzipFile(filename='', fileobj=output, mode='wb', mtime=0) as stream:
            stream.write(raw)
        raw = output.getvalue()
    return base64.b64encode(raw).decode()


def shared_assets(public):
    names = ('preview', 'web') if public else ('preview', 'web', 'admin')
    counts = Counter(
        (asset['source'], asset['compressed'])
        for name in names
        for asset in read_recipe(name)['manifest'].values() if asset['source'] not in PAGES
    )
    refs, payloads = {}, {}
    for (source, compressed), count in sorted(counts.items()):
        if count <= 1:
            continue
        encoded = encode_asset((SOURCE / 'assets' / source).read_bytes(), compressed)
        key = hashlib.sha256(encoded.encode()).hexdigest()
        refs[source, compressed] = key
        payloads[key] = encoded
    return refs, payloads


def build(name, public=False, refs=None):
    if name == 'map':
        return template(name, public).encode()
    recipe = read_recipe(name)
    if name == 'preview':
        refs, payloads = shared_assets(public)
        recipe['shared'] = payloads
    assets = recipe.pop('manifest')
    if name == 'preview' and public:
        admin = next(item['uuid'] for item in recipe['ext_resources'] if item['id'] == 'admin')
        recipe['ext_resources'] = [item for item in recipe['ext_resources'] if item['uuid'] != admin]
        if 'page_order' in recipe:
            recipe['page_order'] = [item for item in recipe['page_order'] if item != admin]
        del assets[admin]
    for item in assets.values():
        source = item.pop('source')
        compressed = item['compressed']
        key = (refs or {}).get((source, compressed))
        if key:
            item['data'] = '@@asset:' + key + '@@'
        else:
            raw = build(source, public, refs) if source in PAGES else (SOURCE / 'assets' / source).read_bytes()
            item['data'] = encode_asset(raw, compressed)
    shell = (SOURCE / (name + '.shell.html')).read_text(encoding='utf-8')
    if name == 'preview':
        shell = shell.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  <meta name="robots" content="noindex,nofollow">\n  <meta name="description" content="Mr. Keramika · Predogled keramičarskih storitev / Tiling services demo">', 1)
    for key, value in {**recipe, 'manifest': assets, 'template': template(name, public)}.items():
        assert shell.count('@' + key + '@') == 1, (name, key)
        shell = shell.replace('@' + key + '@', pack(value), 1)
    return shell.encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Check existing exports instead of writing them.')
    args = parser.parse_args()
    for variant, filename in ARTIFACTS.items():
        output = ROOT / filename
        raw = build('preview', variant == 'public')
        if args.check:
            if not output.is_file() or output.read_bytes() != raw:
                raise SystemExit('Export is out of date: ' + filename)
        else:
            output.write_bytes(raw)
        print(f'{filename}: {len(raw):,} bytes')


if __name__ == '__main__':
    main()
