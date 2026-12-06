// Small in-memory imitation of the Supabase endpoints the website uses.
// Used only by tests/e2e; it mirrors the access rules in supabase/schema.sql.
import http from 'node:http';

export function startFakeSupabase(port = 0) {
  const users = {
    'roman@example.test': { id: '00000000-0000-0000-0000-00000000000a', password: 'pravilno-geslo-123', admin: true },
    'stranger@example.test': { id: '00000000-0000-0000-0000-00000000000b', password: 'pravilno-geslo-123', admin: false },
  };
  const tokens = new Map();
  const rows = { draft: { content: {}, revision: 1 }, published: { content: {}, revision: 1 } };
  const files = new Map();
  const calls = [];

  const userFor = req => tokens.get((req.headers.authorization || '').replace(/^Bearer /, ''));
  const send = (res, status, body, headers = {}) => {
    res.writeHead(status, { 'content-type': 'application/json', ...headers });
    res.end(body === undefined ? '' : typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
  };
  const body = req => new Promise(resolve => {
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
  });
  const session = (email, user) => {
    const token = 'tok-' + Math.random().toString(16).slice(2);
    tokens.set(token, { email, ...user });
    return { access_token: token, refresh_token: 'r-' + token, token_type: 'bearer', expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: user.id, email, aud: 'authenticated', role: 'authenticated' } };
  };

  const server = http.createServer(async (req, res) => {
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-headers', '*');
    res.setHeader('access-control-allow-methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
    res.setHeader('access-control-expose-headers', '*');
    if (req.method === 'OPTIONS') return send(res, 204);
    const url = new URL(req.url, 'http://x');
    const raw = await body(req);
    calls.push(req.method + ' ' + url.pathname);
    const user = userFor(req);
    const json = () => JSON.parse(raw.toString() || '{}');

    if (url.pathname === '/auth/v1/token') {
      const { email, password } = json();
      const found = users[email];
      if (!found || found.password !== password) return send(res, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials', code: 'invalid_credentials' });
      return send(res, 200, session(email, found));
    }
    if (url.pathname === '/auth/v1/user') {
      if (!user) return send(res, 401, { message: 'no' });
      return send(res, 200, { id: user.id, email: user.email, aud: 'authenticated', role: 'authenticated' });
    }
    if (url.pathname === '/auth/v1/logout') return send(res, 204);
    if (url.pathname === '/auth/v1/recover') return send(res, 200, {});

    if (url.pathname === '/rest/v1/site_admins') {
      if (!user) return send(res, 401, { message: 'permission denied' });
      const list = user.admin ? [{ user_id: user.id }] : [];
      if ((req.headers.accept || '').includes('vnd.pgrst.object')) {
        if (!list.length) return send(res, 406, { code: 'PGRST116', message: 'no rows', details: 'The result contains 0 rows' });
        return send(res, 200, list[0]);
      }
      return send(res, 200, list);
    }
    if (url.pathname === '/rest/v1/site_content') {
      const visible = Object.entries(rows).filter(([id]) => id === 'published' || user?.admin);
      const id = url.searchParams.get('id')?.replace(/^eq\./, '');
      if (req.method === 'GET') {
        return send(res, 200, visible.filter(([key]) => !id || key === id)
          .map(([key, row]) => ({ id: key, content: row.content, revision: row.revision })));
      }
      if (req.method === 'PATCH') {
        const revision = Number(url.searchParams.get('revision')?.replace(/^eq\./, ''));
        const update = json();
        if (!user?.admin || id !== 'draft' || rows.draft.revision !== revision) return send(res, 200, []);
        rows.draft = { content: update.content, revision: update.revision };
        return send(res, 200, [{ revision: rows.draft.revision }]);
      }
    }
    if (url.pathname === '/rest/v1/rpc/publish_site') {
      if (!user?.admin) return send(res, 403, { code: '42501', message: 'not allowed' });
      if (json().expected_revision !== rows.draft.revision) return send(res, 400, { code: '40001', message: 'draft changed' });
      const content = { ...rows.draft.content, projects: (rows.draft.content.projects || []).filter(p => p.published === true) };
      rows.published = { content, revision: rows.published.revision + 1 };
      return send(res, 200, rows.published.revision);
    }
    const upload = /^\/storage\/v1\/object\/media\/([0-9a-f]{64}\.(?:webp|jpg|png))$/.exec(url.pathname);
    if (upload && req.method === 'POST') {
      if (!user?.admin) return send(res, 403, { statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' });
      if (files.has(upload[1])) return send(res, 400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' });
      files.set(upload[1], { type: req.headers['content-type'], data: raw });
      return send(res, 200, { Key: 'media/' + upload[1] });
    }
    const download = /^\/storage\/v1\/object\/public\/media\/(.+)$/.exec(url.pathname);
    if (download && files.has(download[1])) {
      const file = files.get(download[1]);
      res.writeHead(200, { 'content-type': file.type });
      return res.end(file.data);
    }
    send(res, 404, { message: 'not found: ' + url.pathname });
  });
  return new Promise(resolve => server.listen(port, '127.0.0.1', () =>
    resolve({ server, url: 'http://127.0.0.1:' + server.address().port, rows, files, calls })));
}
