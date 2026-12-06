"""Turn the prototype editor into the production editor served at /admin/editor.html."""
import json

TEXT = {
    'sl': {
        'prototype': 'UREJANJE',
        'sampleNotice': 'Shranjene spremembe so osnutek. Obiskovalci jih vidijo po kliku »Objavi«.',
        'loginHeading': 'Administracija',
        'sampleLogin': 'Za nadaljevanje se prijavite.',
        'signOut': 'Odjava',
        'sessionSave': 'Sprememb ni bilo mogoče shraniti v bazo. Poskusite znova.',
        'backupTitle': 'Varnostna kopija',
        'backupHint': 'Prenesite vso vsebino spletne strani v datoteko. Vsebuje tudi neobjavljene osnutke galerije, zato je ne delite.',
        'backupInvalid': 'Kopije ni bilo mogoče prebrati. Izberite veljavno datoteko z varnostno kopijo.',
        'storageWarning': 'Sprememb ni bilo mogoče shraniti v bazo. Preden zaprete stran, prenesite varnostno kopijo.',
        'publicEmailHint': 'Javni e-poštni naslov v nogi spletne strani.',
        'savePublish': 'Shrani',
    },
    'en': {
        'prototype': 'EDITING',
        'sampleNotice': 'Saved changes are a draft. Visitors see them after you click “Publish”.',
        'loginHeading': 'Administration',
        'sampleLogin': 'Sign in to continue.',
        'signOut': 'Sign out',
        'sessionSave': 'The changes could not be saved to the database. Please try again.',
        'backupTitle': 'Backup',
        'backupHint': 'Download all website content to a file. It also contains unpublished gallery drafts, so do not share it.',
        'backupInvalid': 'The backup could not be read. Choose a valid backup file.',
        'storageWarning': 'The changes could not be saved to the database. Download a backup before closing the page.',
        'publicEmailHint': 'Public e-mail address in the website footer.',
        'savePublish': 'Save',
    },
    'cs': {
        'prototype': 'ÚPRAVY',
        'sampleNotice': 'Uložené změny jsou koncept. Návštěvníci je uvidí po kliknutí na „Zveřejnit“.',
        'loginHeading': 'Administrace',
        'sampleLogin': 'Pro pokračování se přihlaste.',
        'signOut': 'Odhlásit',
        'sessionSave': 'Změny se nepodařilo uložit do databáze. Zkuste to znovu.',
        'backupTitle': 'Záloha',
        'backupHint': 'Stáhněte celý obsah webu do souboru. Obsahuje i nezveřejněné koncepty galerie, proto ho nesdílejte.',
        'backupInvalid': 'Zálohu se nepodařilo načíst. Vyberte platný soubor se zálohou.',
        'storageWarning': 'Změny se nepodařilo uložit do databáze. Před zavřením stránky si stáhněte zálohu.',
        'publicEmailHint': 'Veřejný e-mail v zápatí webu.',
        'savePublish': 'Uložit',
    },
}


def replace_once(source, old, new):
    if source.count(old) != 1:
        raise ValueError('Production admin adapter no longer matches: ' + old[:80])
    return source.replace(old, new, 1)


def adapt_admin(source, demo_model, media_base):
    """Return the editor page. `demo_model` already contains the defaults."""
    source = replace_once(source, '/* @demo-model */', demo_model)
    overrides = ''.join(
        f'Object.assign(ADMIN_TEXT[{json.dumps(lang)}], {json.dumps(values, ensure_ascii=False)});\n'
        for lang, values in TEXT.items())
    source = replace_once(source, 'class Component extends DCLogic {', overrides + 'class Component extends DCLogic {')
    # Only the administration host may embed the editor and talk to it.
    source = replace_once(source, "    window.parent.postMessage({ mrkSite: 'request' }, '*');\n",
                          "    if (window.parent === window) { window.location.replace('/admin/'); return; }\n"
                          "    window.parent.postMessage({ mrkSite: 'request' }, '*');\n")
    if source.count(", '*');") != 7:
        raise ValueError('Unexpected number of editor messages')
    source = source.replace(", '*');", ", window.location.origin);")
    head = ('<meta charset="utf-8">\n<meta name="robots" content="noindex,nofollow">\n'
            f'<script>globalThis.__mrkMediaBase = {json.dumps(media_base)};</script>')
    return replace_once(source, '<meta charset="utf-8">', head)
