// Loads the content Roman published in the administration and shows it
// on the public page. Without a connection the page keeps the content
// that was built into it, so phone and e-mail always stay visible.
(() => {
  const CONFIG = /* @config */ {};
  /* @demo-model */
  /* @public-site */

  const production = window.__mrkProduction;
  const root = document.documentElement;
  if (!production || !CONFIG.supabaseUrl || !CONFIG.supabaseAnonKey) return;

  const preview = new URLSearchParams(window.location.search).get('preview') === 'draft';
  const finish = () => root.removeAttribute('data-mrk-loading');
  root.setAttribute('data-mrk-loading', '');
  const style = document.createElement('style');
  style.textContent = 'html[data-mrk-loading] #dc-root { visibility: hidden; }';
  document.head.appendChild(style);
  const failsafe = setTimeout(finish, 2500);

  function deliver(content) {
    if (!content || typeof content !== 'object' || Array.isArray(content)) return;
    const merged = { ...content, ...demoSettings(content), projects: Array.isArray(content.projects) ? content.projects : [] };
    const site = publicSite(merged);
    production.latest = site;
    window.dispatchEvent(new CustomEvent('mrk-content', { detail: site }));
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  async function previewToken() {
    await loadScript('/assets/supabase.js');
    const client = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
    const { data } = await client.auth.getSession();
    return data.session?.access_token || '';
  }

  function showPreviewBanner(ok) {
    const banner = document.createElement('div');
    banner.setAttribute('role', 'status');
    banner.textContent = ok
      ? (production.lang === 'en' ? 'Draft preview – visitors do not see these changes yet.' : 'Predogled osnutka – obiskovalci teh sprememb še ne vidijo.')
      : (production.lang === 'en' ? 'Draft preview is available only after signing in at /admin.' : 'Predogled osnutka je na voljo le po prijavi na /admin.');
    banner.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;padding:10px 14px;border-radius:6px;' +
      'background:#00C2E6;color:#0D1B24;font:600 14px/1.4 Montserrat,system-ui,sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.3)';
    document.body.appendChild(banner);
  }

  (async () => {
    let token = '';
    if (preview) {
      try { token = await previewToken(); } catch {}
    }
    const row = preview && token ? 'draft' : 'published';
    try {
      const response = await fetch(CONFIG.supabaseUrl + '/rest/v1/site_content?select=content&id=eq.' + row, {
        headers: { apikey: CONFIG.supabaseAnonKey, Authorization: 'Bearer ' + (token || CONFIG.supabaseAnonKey) },
        cache: 'no-store',
      });
      if (response.ok) {
        const [item] = await response.json();
        if (item && item.content && Object.keys(item.content).length) deliver(item.content);
      }
    } catch {}
    clearTimeout(failsafe);
    finish();
    if (preview) {
      if (document.body) showPreviewBanner(!!token);
      else window.addEventListener('DOMContentLoaded', () => showPreviewBanner(!!token));
    }
  })();
})();
