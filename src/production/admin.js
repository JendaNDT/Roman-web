// Mr. Keramika – production administration host.
// Signs the administrator in with Supabase, runs the existing editor in an
// iframe and stores its changes as a draft. "Objavi" makes the draft public.
// Permissions are enforced by the database (see supabase/schema.sql).
(() => {
  const CONFIG = /* @config */ {};
  globalThis.__mrkMediaBase = CONFIG.supabaseUrl
    ? CONFIG.supabaseUrl + '/storage/v1/object/public/' + CONFIG.bucket + '/' : '';
  /* @demo-model */
  /* @migrations */

  const TEXT = {
    sl: {
      title: 'Prijava v administracijo', intro: 'Prijavite se s svojim e-poštnim naslovom in geslom.',
      email: 'E-pošta', password: 'Geslo', signIn: 'Prijava', signingIn: 'Prijavljanje …',
      forgot: 'Pozabljeno geslo?', back: 'Nazaj na prijavo',
      forgotTitle: 'Novo geslo', forgotIntro: 'Vpišite e-pošto. Če ima račun dostop, boste prejeli povezavo za novo geslo.',
      sendLink: 'Pošlji povezavo', linkSent: 'Če račun obstaja, je povezava poslana. Preverite e-pošto.',
      newPassword: 'Novo geslo (vsaj 10 znakov)', savePassword: 'Shrani geslo', passwordSaved: 'Geslo je shranjeno.',
      badLogin: 'Prijava ni uspela. Preverite e-pošto in geslo.', failed: 'Povezava ni uspela. Poskusite znova.',
      shortPassword: 'Geslo mora imeti vsaj 10 znakov.',
      denied: 'Ta račun nima dostopa do administracije.', signOut: 'Odjava',
      notConfigured: 'Administracija še ni povezana z bazo podatkov.',
      loading: 'Nalaganje …', published: 'Vse spremembe so objavljene.',
      dirty: 'Shranjene spremembe še niso objavljene.', publish: 'Objavi', publishing: 'Objavljanje …',
      publishedNow: 'Objavljeno. Obiskovalci vidijo nove spremembe.', publishFailed: 'Objava ni uspela. Poskusite znova.',
      publishConflict: 'Osnutek se je medtem spremenil. Preglejte ga in objavite znova.',
      confirmPublish: 'Objavim shranjene spremembe na spletni strani?',
      preview: 'Predogled osnutka', site: 'Spletna stran',
      unsaved: 'Imate neshranjene spremembe. Res želite zapustiti stran?',
      loadFailed: 'Vsebine ni bilo mogoče naložiti. Osvežite stran.',
    },
    en: {
      title: 'Sign in to the administration', intro: 'Sign in with your e-mail address and password.',
      email: 'E-mail', password: 'Password', signIn: 'Sign in', signingIn: 'Signing in …',
      forgot: 'Forgot password?', back: 'Back to sign-in',
      forgotTitle: 'New password', forgotIntro: 'Enter your e-mail. If the account has access, you will receive a link to set a new password.',
      sendLink: 'Send link', linkSent: 'If the account exists, the link has been sent. Check your e-mail.',
      newPassword: 'New password (at least 10 characters)', savePassword: 'Save password', passwordSaved: 'Password saved.',
      badLogin: 'Sign-in failed. Check your e-mail and password.', failed: 'Connection failed. Please try again.',
      shortPassword: 'The password must have at least 10 characters.',
      denied: 'This account has no access to the administration.', signOut: 'Sign out',
      notConfigured: 'The administration is not connected to the database yet.',
      loading: 'Loading …', published: 'All changes are published.',
      dirty: 'Saved changes are not published yet.', publish: 'Publish', publishing: 'Publishing …',
      publishedNow: 'Published. Visitors now see the changes.', publishFailed: 'Publishing failed. Please try again.',
      publishConflict: 'The draft changed in the meantime. Review it and publish again.',
      confirmPublish: 'Publish the saved changes on the website?',
      preview: 'Draft preview', site: 'Website',
      unsaved: 'You have unsaved changes. Leave the page?',
      loadFailed: 'The content could not be loaded. Refresh the page.',
    },
    cs: {
      title: 'Přihlášení do administrace', intro: 'Přihlaste se svým e-mailem a heslem.',
      email: 'E-mail', password: 'Heslo', signIn: 'Přihlásit', signingIn: 'Přihlašování …',
      forgot: 'Zapomenuté heslo?', back: 'Zpět na přihlášení',
      forgotTitle: 'Nové heslo', forgotIntro: 'Zadejte e-mail. Pokud má účet přístup, přijde vám odkaz na nastavení nového hesla.',
      sendLink: 'Poslat odkaz', linkSent: 'Pokud účet existuje, odkaz byl odeslán. Zkontrolujte e-mail.',
      newPassword: 'Nové heslo (alespoň 10 znaků)', savePassword: 'Uložit heslo', passwordSaved: 'Heslo je uložené.',
      badLogin: 'Přihlášení se nepovedlo. Zkontrolujte e-mail a heslo.', failed: 'Spojení se nepovedlo. Zkuste to znovu.',
      shortPassword: 'Heslo musí mít alespoň 10 znaků.',
      denied: 'Tento účet nemá přístup do administrace.', signOut: 'Odhlásit',
      notConfigured: 'Administrace zatím není připojená k databázi.',
      loading: 'Načítání …', published: 'Všechny změny jsou zveřejněné.',
      dirty: 'Uložené změny zatím nejsou zveřejněné.', publish: 'Zveřejnit', publishing: 'Zveřejňování …',
      publishedNow: 'Zveřejněno. Návštěvníci vidí nové změny.', publishFailed: 'Zveřejnění se nepovedlo. Zkuste to znovu.',
      publishConflict: 'Koncept se mezitím změnil. Zkontrolujte ho a zveřejněte znovu.',
      confirmPublish: 'Zveřejnit uložené změny na webu?',
      preview: 'Náhled konceptu', site: 'Web',
      unsaved: 'Máte neuložené změny. Opravdu chcete stránku opustit?',
      loadFailed: 'Obsah se nepodařilo načíst. Obnovte stránku.',
    },
  };
  const LANGS = ['sl', 'en', 'cs'];
  const PREFS_KEY = 'mrk-admin-prefs';

  function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); }
    catch { return null; }
  }
  function writeJson(key, value) {
    try {
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch { return false; }
  }

  const prefs = readJson(PREFS_KEY) || {};
  const browserLang = (navigator.language || '').slice(0, 2);
  let lang = LANGS.includes(prefs.uiLang) ? prefs.uiLang : LANGS.includes(browserLang) ? browserLang : 'sl';
  const t = key => TEXT[lang][key];
  const app = document.getElementById('app');

  function h(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value == null || value === false) continue;
      if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else if (key === 'text') node.textContent = value;
      else node.setAttribute(key, value === true ? '' : value);
    }
    for (const child of children.flat()) if (child != null) node.append(child);
    return node;
  }

  // ---------- Pure helpers (also covered by tests) ----------
  function normalizeSite(content) {
    const site = content && typeof content === 'object' ? content : {};
    const migrated = site.copyRevision === 2 ? site : updateDefaultTranslations({ ...demoSettings(site), ...site });
    return { ...migrated, ...demoSettings(migrated), projects: Array.isArray(migrated.projects) ? migrated.projects : [],
      galleryRevision: 1, copyRevision: 2 };
  }

  function canonical(value) {
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (value && typeof value === 'object') {
      return '{' + Object.keys(value).filter(key => value[key] !== undefined).sort()
        .map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
    }
    return JSON.stringify(value);
  }

  function publicCopy(site) {
    return { ...site, projects: (site.projects || []).filter(project => project.published === true) };
  }

  function imageSlots(site) {
    const slots = [];
    for (const key of ['hero', 'logo', 'owner']) {
      slots.push({ get: s => s.appearance?.[key], set: (s, url) => { s.appearance[key] = url; } });
    }
    (site.projects || []).forEach((project, p) => project.photos.forEach((_, i) => slots.push({
      get: s => s.projects[p].photos[i].url, set: (s, url) => { s.projects[p].photos[i].url = url; },
    })));
    return slots;
  }

  async function sha256Hex(bytes) {
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  }

  function decodeDataUrl(url) {
    const match = /^data:(image\/(?:png|jpe?g|webp));base64,([a-z0-9+/]+=*)$/i.exec(url);
    if (!match) return null;
    const binary = atob(match[2]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const type = match[1].toLowerCase().replace('jpg', 'jpeg');
    return { bytes, type, ext: { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[type] };
  }

  // Replace embedded photos (data: URLs) with files in Supabase Storage.
  async function storeMedia(site, upload) {
    const copy = JSON.parse(JSON.stringify(site));
    const done = new Map();
    for (const slot of imageSlots(copy)) {
      const value = slot.get(copy);
      if (typeof value !== 'string' || !value.startsWith('data:')) continue;
      if (!done.has(value)) {
        const file = decodeDataUrl(value);
        if (!file) throw new Error('imageType');
        const name = (await sha256Hex(file.bytes)) + '.' + file.ext;
        await upload(name, file);
        done.set(value, globalThis.__mrkMediaBase + name);
      }
      slot.set(copy, done.get(value));
    }
    return copy;
  }

  window.__mrkAdminTest = { normalizeSite, canonical, publicCopy, storeMedia, decodeDataUrl };
  if (window.__mrkAdminTestOnly) return;

  // ---------- Screens ----------
  const logo = '/assets/bdfbd665f4ab817d.png';

  function langSwitch(rerender) {
    return h('div', { class: 'mrk-langs', role: 'group', 'aria-label': 'Jezik / Language / Jazyk' },
      LANGS.map(code => h('button', {
        type: 'button', 'aria-pressed': String(code === lang), lang: code, text: code.toUpperCase(),
        onclick: () => { lang = code; prefs.uiLang = code; writeJson(PREFS_KEY, prefs); rerender(); },
      })));
  }

  function card(...body) {
    return h('div', { class: 'mrk-center' }, h('section', { class: 'mrk-card' },
      h('div', { class: 'mrk-card-head' }, h('img', { src: logo, alt: 'Mr. Keramika – Roman Urek s.p.' })),
      h('div', { class: 'mrk-card-body' }, ...body)));
  }

  function show(node) {
    app.replaceChildren(node);
    document.documentElement.lang = lang;
    const focus = node.querySelector('input, button.mrk-button');
    if (focus && !node.classList.contains('mrk-editor')) focus.focus();
  }

  function message(text, kind = 'mrk-error') {
    return h('p', { class: kind, role: kind === 'mrk-error' ? 'alert' : 'status', text });
  }

  function showLoginScreen(note) {
    const status = h('div');
    if (note) status.append(note);
    const email = h('input', { type: 'email', name: 'email', autocomplete: 'username', required: true });
    const password = h('input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true });
    const submit = h('button', { class: 'mrk-button', type: 'submit', text: t('signIn') });
    const form = h('form', { style: 'display:flex;flex-direction:column;gap:14px', onsubmit: async event => {
      event.preventDefault();
      submit.disabled = true;
      submit.textContent = t('signingIn');
      status.replaceChildren();
      const { error } = await client.auth.signInWithPassword({ email: email.value.trim(), password: password.value });
      if (error) {
        submit.disabled = false;
        submit.textContent = t('signIn');
        status.replaceChildren(message(error.status === 400 ? t('badLogin') : t('failed')));
        password.select();
      }
    } },
    h('label', {}, t('email'), email), h('label', {}, t('password'), password), status, submit);
    show(card(langSwitch(() => showLoginScreen()), h('h1', { text: t('title') }), h('p', { text: t('intro') }), form,
      h('button', { type: 'button', class: 'mrk-link', text: t('forgot'), onclick: showForgotScreen })));
  }

  function showForgotScreen() {
    const status = h('div');
    const email = h('input', { type: 'email', name: 'email', autocomplete: 'username', required: true });
    const submit = h('button', { class: 'mrk-button', type: 'submit', text: t('sendLink') });
    const form = h('form', { style: 'display:flex;flex-direction:column;gap:14px', onsubmit: async event => {
      event.preventDefault();
      submit.disabled = true;
      const { error } = await client.auth.resetPasswordForEmail(email.value.trim(), {
        redirectTo: window.location.origin + '/admin/',
      });
      submit.disabled = false;
      status.replaceChildren(error && error.status !== 429 && !error.status ? message(t('failed')) : message(t('linkSent'), 'mrk-ok'));
    } }, h('label', {}, t('email'), email), status, submit);
    show(card(h('h1', { text: t('forgotTitle') }), h('p', { text: t('forgotIntro') }), form,
      h('button', { type: 'button', class: 'mrk-link', text: t('back'), onclick: () => showLoginScreen() })));
  }

  function showRecoveryScreen() {
    const status = h('div');
    const password = h('input', { type: 'password', name: 'new-password', autocomplete: 'new-password', required: true, minlength: '10' });
    const submit = h('button', { class: 'mrk-button', type: 'submit', text: t('savePassword') });
    const form = h('form', { style: 'display:flex;flex-direction:column;gap:14px', onsubmit: async event => {
      event.preventDefault();
      if (password.value.length < 10) return status.replaceChildren(message(t('shortPassword')));
      submit.disabled = true;
      const { error } = await client.auth.updateUser({ password: password.value });
      submit.disabled = false;
      if (error) return status.replaceChildren(message(error.message || t('failed')));
      recovering = false;
      startEditor(message(t('passwordSaved'), 'mrk-ok'));
    } }, h('label', {}, t('newPassword'), password), status, submit);
    show(card(h('h1', { text: t('forgotTitle') }), form));
  }

  function showDenied() {
    show(card(h('h1', { text: t('denied') }),
      h('button', { type: 'button', class: 'mrk-button', text: t('signOut'), onclick: () => client.auth.signOut() })));
  }

  function showFatal(text) {
    show(card(message(text)));
  }

  // ---------- Editor ----------
  let client, session, recovering = false, editorStarted = false;
  let draft = null, published = null, frame = null, bar = null, queue = Promise.resolve();
  let localDraftDirty = false;

  const draftKey = () => 'mrk-admin-draft:' + (session?.user?.id || '');

  async function fetchRows() {
    const { data, error } = await client.from('site_content').select('id, content, revision');
    if (error) throw error;
    const rows = Object.fromEntries(data.map(row => [row.id, row]));
    if (!rows.draft) throw new Error('denied');
    draft = { site: normalizeSite(rows.draft.content), revision: rows.draft.revision };
    published = rows.published ? normalizeSite(rows.published.content) : null;
  }

  function hasUnpublished() {
    return !published || canonical(publicCopy(draft.site)) !== canonical(publicCopy(published));
  }

  function updateBar(note, state) {
    if (!bar) return;
    const dirty = hasUnpublished();
    bar.status.textContent = note || (dirty ? t('dirty') : t('published'));
    bar.status.dataset.state = state || (dirty ? 'dirty' : 'ok');
    bar.publish.disabled = !dirty || bar.busy;
    bar.publish.textContent = bar.busy ? t('publishing') : t('publish');
    bar.preview.textContent = t('preview');
    bar.signOut.textContent = t('signOut');
  }

  function post(data) {
    frame?.contentWindow?.postMessage(data, window.location.origin);
  }

  function sendState(initial) {
    const data = { mrkSite: 'state', site: draft.site };
    if (initial) {
      data.draft = readJson(draftKey()) || undefined;
      data.prefs = { uiLang: lang, dark: !!prefs.dark, svcConfirmed: !!prefs.svcConfirmed, logoReady: !!prefs.logoReady, loggedIn: true };
    }
    post(data);
  }

  async function upload(name, file) {
    const { error } = await client.storage.from(CONFIG.bucket).upload(name, file.bytes, {
      contentType: file.type, cacheControl: '31536000', upsert: false,
    });
    if (error && !/exists|duplicate/i.test(error.message || '') && String(error.statusCode) !== '409') throw error;
  }

  async function saveFromEditor(data) {
    const reply = extra => post({ mrkSite: 'saved', id: data.id, message: data.message, site: draft.site, ...extra });
    let result;
    if (data.mrkSite === 'restore') {
      const backup = parseDemoBackup(data.backup);
      result = backup ? { site: normalizeSite(updateDefaultTranslations(backup)) } : { error: 'backupInvalid' };
    } else {
      result = applyDemoPatch(draft.site, data);
    }
    if (result.error) return reply({ error: result.error, stored: true });
    try {
      const next = normalizeSite(await storeMedia(result.site, upload));
      const { data: rows, error } = await client.from('site_content')
        .update({ content: next, revision: draft.revision + 1 })
        .eq('id', 'draft').eq('revision', draft.revision).select('revision');
      if (error) throw error;
      if (!rows.length) {
        await fetchRows();
        updateBar();
        return reply({ error: 'saveConflict', stored: true });
      }
      draft = { site: next, revision: rows[0].revision };
      updateBar();
      reply({ stored: true });
    } catch {
      reply({ error: 'saveFailed', stored: true });
    }
  }

  async function publish() {
    if (!window.confirm(t('confirmPublish'))) return;
    bar.busy = true;
    updateBar();
    let note, state;
    try {
      const { error } = await client.rpc('publish_site', { expected_revision: draft.revision });
      if (error) {
        note = error.code === '40001' ? t('publishConflict') : t('publishFailed');
        state = 'error';
      } else note = t('publishedNow');
      await fetchRows();
      sendState(false);
    } catch {
      note = t('publishFailed');
      state = 'error';
    }
    bar.busy = false;
    updateBar(note, state);
  }

  function openPreview(hash) {
    const lng = /^#en/.test(hash || '') ? 'en' : 'sl';
    window.open((lng === 'en' ? '/en/' : '/') + '?preview=draft' + (hash || ''), '_blank', 'noopener');
  }

  function onEditorMessage(event) {
    if (!frame || event.source !== frame.contentWindow || event.origin !== window.location.origin || !event.data) return;
    const data = event.data;
    if (data.mrkSite === 'request') sendState(true);
    if (data.mrkSite === 'draft') {
      localDraftDirty = !!data.draft;
      writeJson(draftKey(), data.draft || null);
    }
    if (data.mrkSite === 'save' || data.mrkSite === 'restore') {
      queue = queue.then(() => saveFromEditor(data)).catch(() => {});
    }
    if (data.mrk === 'web') {
      const section = ['about', 'about/slogan', 'about/contact', 'contact'].includes(data.section) ? '/' + data.section : '';
      openPreview(['sl', 'en'].includes(data.language) ? '#' + data.language + section : '');
    }
    if (LANGS.includes(data.mrkLanguage) && data.mrkLanguage !== lang) {
      lang = data.mrkLanguage;
      prefs.uiLang = lang;
      writeJson(PREFS_KEY, prefs);
      document.documentElement.lang = lang;
      updateBar();
    }
    if (data.mrkPrefs) {
      const { dark, svcConfirmed, logoReady, loggedIn } = data.mrkPrefs;
      Object.assign(prefs, { dark: !!dark, svcConfirmed: !!svcConfirmed, logoReady: !!logoReady });
      writeJson(PREFS_KEY, prefs);
      if (loggedIn === false) client.auth.signOut();
    }
  }

  async function startEditor(note) {
    if (editorStarted) return;
    editorStarted = true;
    show(card(h('p', { text: t('loading') })));
    try {
      const { data: admin, error } = await client.from('site_admins').select('user_id').eq('user_id', session.user.id).maybeSingle();
      if (error) throw error;
      if (!admin) { editorStarted = false; return showDenied(); }
      await fetchRows();
    } catch {
      editorStarted = false;
      return showFatal(t('loadFailed'));
    }
    bar = {
      status: h('span', { class: 'mrk-status', role: 'status' }),
      publish: h('button', { type: 'button', class: 'mrk-button', onclick: publish }),
      preview: h('button', { type: 'button', class: 'mrk-plain', onclick: () => openPreview('') }),
      signOut: h('button', { type: 'button', class: 'mrk-plain', onclick: () => client.auth.signOut() }),
      busy: false,
    };
    frame = h('iframe', { class: 'mrk-frame', src: '/admin/editor.html', title: 'Mr. Keramika – Administracija' });
    const editor = h('div', { class: 'mrk-editor' },
      h('div', { class: 'mrk-bar' }, h('strong', { text: 'Mr. Keramika' }), bar.status, bar.preview, bar.publish, bar.signOut),
      frame);
    show(editor);
    updateBar(note?.textContent);
  }

  function stopEditor() {
    editorStarted = false;
    frame = null;
    bar = null;
    draft = null;
    localDraftDirty = false;
  }

  async function main() {
    if (!CONFIG.supabaseUrl || !CONFIG.supabaseAnonKey || !window.supabase) return showFatal(t('notConfigured'));
    client = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    window.addEventListener('message', onEditorMessage);
    window.addEventListener('beforeunload', event => {
      if (localDraftDirty) { event.preventDefault(); event.returnValue = t('unsaved'); }
    });
    client.auth.onAuthStateChange((event, next) => {
      session = next;
      if (event === 'PASSWORD_RECOVERY') {
        recovering = true;
        return setTimeout(showRecoveryScreen);
      }
      if (recovering) return;
      if (!next) {
        stopEditor();
        return setTimeout(() => showLoginScreen());
      }
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') setTimeout(() => startEditor());
    });
  }

  main();
})();
