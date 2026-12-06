"""Build only the public Mr. Keramika site, without the prototype wrapper."""
import argparse
import base64
from html import escape
import json
import os
from pathlib import Path
import re
import shutil
from urllib.parse import urlparse

from production_admin import adapt_admin
from production_web import adapt_web

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src'
OUT = ROOT / 'dist'
STYLES = ('web-fonts', 'web-layout')
TEXT = {
    'sl': ('Mr. Keramika | Keramičarske storitve v Gorenjski',
           'Polaganje keramičnih ploščic in prenova kopalnic v Gorenjski.',
           'Odprite obrazec za povpraševanje', 'Pokličite ali pišite za ponudbo.'),
    'en': ('Mr. Keramika | Tiling services in Gorenjska',
           'Indoor and outdoor tiling and bathroom renovations in Gorenjska.',
           'Open the enquiry form', 'Call or email for a quote.'),
}


def extract(source, start, end):
    """Return the code between `start` (included) and `end` (excluded)."""
    if source.count(start) != 1:
        raise ValueError(f'Expected exactly one code marker: {start[:80]}')
    begin = source.index(start)
    finish = source.index(end, begin)
    return source[begin:finish]


def jwt_payload(key):
    parts = key.split('.')
    if len(parts) != 3:
        return ''
    try:
        return base64.urlsafe_b64decode(parts[1] + '=' * (-len(parts[1]) % 4)).decode('utf-8', 'replace')
    except ValueError:
        return ''


def load_config(parser):
    config = json.loads((ROOT / 'site-config.json').read_text(encoding='utf-8'))
    url = os.getenv('SUPABASE_URL', '').strip() or config.get('supabaseUrl', '').strip()
    key = os.getenv('SUPABASE_ANON_KEY', '').strip() or config.get('supabaseAnonKey', '').strip()
    url = url.rstrip('/')
    local_test = os.getenv('MRK_ALLOW_LOCAL_SUPABASE') == '1' and re.fullmatch(r'http://127\.0\.0\.1:[0-9]+', url)
    if url and not local_test and not re.fullmatch(r'https://[a-z0-9-]+\.supabase\.co', url):
        parser.error('SUPABASE_URL must look like https://<project>.supabase.co')
    if key and not re.fullmatch(r'[A-Za-z0-9._-]{20,}', key):
        parser.error('SUPABASE_ANON_KEY must be the public (anon or publishable) key.')
    if key.startswith('sb_secret_') or '"service_role"' in jwt_payload(key):
        parser.error('Never put the secret key in the website. Use the publishable (anon) key.')
    bucket = config.get('bucket') or 'media'
    if not re.fullmatch(r'[a-z0-9-]+', bucket):
        parser.error('Invalid storage bucket name.')
    return {'supabaseUrl': url, 'supabaseAnonKey': key, 'bucket': bucket}


def demo_model(defaults):
    model = (SRC / 'demo-model.js').read_text(encoding='utf-8')
    return replace_once(model, '/* @defaults */ {}', pack(defaults))


def runtime_script(config, defaults):
    preview = (SRC / 'preview.html').read_text(encoding='utf-8')
    script = (SRC / 'production' / 'site-runtime.js').read_text(encoding='utf-8')
    script = replace_once(script, '/* @config */ {}', pack(config))
    script = replace_once(script, '/* @demo-model */', demo_model(defaults))
    return replace_once(script, '/* @public-site */', extract(preview, 'function publicSite(site) {', '\nfunction '))


def admin_files(config, defaults):
    preview = (SRC / 'preview.html').read_text(encoding='utf-8')
    host = (SRC / 'production' / 'admin.js').read_text(encoding='utf-8')
    host = replace_once(host, '/* @config */ {}', pack(config))
    host = replace_once(host, '/* @demo-model */', demo_model(defaults))
    host = replace_once(host, '/* @migrations */', extract(preview, 'const formerCopy = ', 'function migrateSite('))
    media_base = (config['supabaseUrl'] + '/storage/v1/object/public/' + config['bucket'] + '/') if config['supabaseUrl'] else ''
    recipe = json.loads((SRC / 'admin.bundle.json').read_text(encoding='utf-8'))
    editor = adapt_admin((SRC / 'admin.html').read_text(encoding='utf-8'), demo_model(defaults), media_base)
    assets = {identifier: '/assets/' + entry['source'] for identifier, entry in recipe['manifest'].items()}
    resources = {x['id']: assets[x['uuid']] for x in recipe['ext_resources']}
    for identifier, url in assets.items():
        editor = editor.replace(identifier, url)
    editor = replace_once(editor, '<meta charset="utf-8">',
                          '<meta charset="utf-8">\n<script>window.__resources = ' + pack(resources) + ';</script>')
    return {
        'index.html': (SRC / 'production' / 'admin.html').read_text(encoding='utf-8'),
        'admin.js': host,
        'admin.css': (SRC / 'production' / 'admin.css').read_text(encoding='utf-8'),
        'editor.html': editor + '\n',
    }, recipe


def replace_once(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f'Expected exactly one template marker: {old[:80]}')
    return source.replace(old, new, 1)


def pack(value):
    return json.dumps(value, ensure_ascii=False).replace('<', '\\u003c')


def contact(tally_id, lang):
    _, _, label, fallback = TEXT[lang]
    rows = ['  <div class="landing-form-card">']
    if tally_id:
        url = f'https://tally.so/r/{tally_id}'
        rows.extend((
            f'    <iframe src="https://tally.so/embed/{tally_id}?transparentBackground=1"'
            f' title="{escape(label)}" loading="lazy" width="100%" height="700" style="border:0"></iframe>',
            f'    <p><a href="{url}" target="_blank" rel="noopener noreferrer">{escape(label)}</a></p>',
        ))
    else:
        rows.append(f'    <p>{escape(fallback)}</p>')
    rows.extend((
        '    <sc-if value="{{ phoneLink }}"><p><a href="{{ phoneLink }}">{{ company.phone }}</a></p></sc-if>',
        '    <sc-if value="{{ emailLink }}"><p><a href="{{ emailLink }}">{{ company.email }}</a></p></sc-if>',
        '  </div>',
    ))
    return '\n'.join(rows)


def render(template, recipe, content, lang, tally_id, origin):
    title, description, _, _ = TEXT[lang]
    path = '/en/' if lang == 'en' else '/'
    meta = f'<meta name="description" content="{escape(description, quote=True)}">'
    if origin:
        meta += f'\n<link rel="canonical" href="{origin + path}">'
        for key, route in (('sl', '/'), ('en', '/en/'), ('x-default', '/')):
            meta += f'\n<link rel="alternate" hreflang="{key}" href="{origin + route}">'
    result = replace_once(template, '<meta name="robots" content="noindex,nofollow">', meta)
    result = replace_once(result, '<html lang="sl" data-opening>', f'<html lang="{lang}" data-opening>')
    result, count = re.subn(r'<title>[^<]+</title>', f'<title>{escape(title)}</title>', result, count=1)
    if count != 1:
        raise ValueError('Missing title')
    result, count = re.subn(r'    <details style="margin-top:16px">.*?</details>',
                            '    <sc-if value="{{ privacyLink }}"><a href="{{ privacyLink }}">{{ t.privacy }}</a></sc-if>',
                            result, count=1, flags=re.S)
    if count != 1:
        raise ValueError('Missing demo privacy notice')
    start = result.index('  <div class="landing-form-card">')
    finish = result.index('</section>', start)
    result = result[:start] + contact(tally_id, lang) + '\n' + result[finish:]
    assets = {identifier: '/assets/' + entry['source'] for identifier, entry in recipe['manifest'].items()}
    resources = {x['id']: assets[x['uuid']] for x in recipe['ext_resources']}
    for style in STYLES:
        result = replace_once(result, f'<!-- @stylesheet:{style} -->',
                              f'<link rel="stylesheet" href="/assets/{style}.css">')
    for identifier, url in assets.items():
        result = result.replace(identifier, url)
    boot = '<script>window.__resources = ' + pack(resources) + '; window.__mrkProduction = ' + pack({'lang': lang, 'content': content}) + ';</script>'
    boot += '\n<script src="/assets/site-runtime.js"></script>'
    result = replace_once(result, '<meta charset="utf-8">', '<meta charset="utf-8">\n' + boot)
    return result + '\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--require-live-config', action='store_true',
                        help='Fail instead of building a contact-only site without real Tally forms.')
    args = parser.parse_args()
    ids = {lang: os.getenv(f'TALLY_FORM_{lang.upper()}', '').strip() for lang in TEXT}
    if any(value and not re.fullmatch(r'[A-Za-z0-9]{5,32}', value) for value in ids.values()):
        parser.error('TALLY_FORM_SL and TALLY_FORM_EN must be Tally form IDs, not URLs.')
    contact_only = os.getenv('ALLOW_CONTACT_ONLY') == '1'
    if args.require_live_config and not contact_only and not all(ids.values()):
        parser.error('Both Tally form IDs are required for an official release.')
    # Netlify sets URL to the site's main address; SITE_ORIGIN overrides it.
    origin = (os.getenv('SITE_ORIGIN', '').strip() or os.getenv('URL', '').strip()).rstrip('/')
    parsed = urlparse(origin)
    if origin and (parsed.scheme != 'https' or not re.fullmatch(r'[A-Za-z0-9.-]+', parsed.netloc) or parsed.path or parsed.query or parsed.fragment):
        parser.error('SITE_ORIGIN must be an HTTPS origin without a path.')
    if args.require_live_config and not origin:
        parser.error('SITE_ORIGIN is required for an official release.')
    config = load_config(parser)
    if args.require_live_config and not (config['supabaseUrl'] and config['supabaseAnonKey']):
        parser.error('Supabase URL and public key are required for an official release (site-config.json).')

    template = adapt_web((SRC / 'web.html').read_text(encoding='utf-8'))
    recipe = json.loads((SRC / 'web.bundle.json').read_text(encoding='utf-8'))
    defaults = json.loads((SRC / 'defaults.json').read_text(encoding='utf-8'))
    content = {**defaults, 'projects': []}  # Gallery photos come from the administration.
    pages = {lang: render(template, recipe, content, lang, ids[lang], origin) for lang in TEXT}
    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / 'en').mkdir(parents=True)
    (OUT / 'assets').mkdir()
    for style in STYLES:
        css = (SRC / f'{style}.css').read_text(encoding='utf-8')
        for identifier, entry in recipe['manifest'].items():
            css = css.replace(identifier, '/assets/' + entry['source'])
        (OUT / 'assets' / f'{style}.css').write_text(css, encoding='utf-8')
    admin, admin_recipe = admin_files(config, defaults)
    (OUT / 'admin').mkdir()
    for name, text in admin.items():
        (OUT / 'admin' / name).write_text(text, encoding='utf-8')
    for entry in [*recipe['manifest'].values(), *admin_recipe['manifest'].values()]:
        shutil.copy2(SRC / 'assets' / entry['source'], OUT / 'assets')
    shutil.copy2(SRC / 'vendor' / 'supabase.js', OUT / 'assets' / 'supabase.js')
    (OUT / 'assets' / 'site-runtime.js').write_text(runtime_script(config, defaults), encoding='utf-8')
    for folder in (OUT, OUT / 'en'):
        (folder / '.image-slots.state.json').write_text('{}\n', encoding='utf-8')
    (OUT / 'index.html').write_text(pages['sl'], encoding='utf-8')
    (OUT / 'en' / 'index.html').write_text(pages['en'], encoding='utf-8')
    print('Built public Slovene and English pages and /admin/ in dist/.')
    if not config['supabaseUrl']:
        print('Missing Supabase settings: /admin/ shows that it is not connected yet.')
    if not all(ids.values()):
        print('Missing Tally IDs: the corresponding pages show direct contact only.')


if __name__ == '__main__':
    main()
