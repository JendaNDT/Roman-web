// End-to-end check of /admin against a fake Supabase (tests/e2e/fake_supabase.mjs).
// Run: node --test tests/e2e/test_admin.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { startFakeSupabase } from './fake_supabase.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const PORT = 8123;
const SITE = 'http://127.0.0.1:' + PORT;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGNgYGD4z0AEMDIAAA/UAQ1N8Nf3AAAAAElFTkSuQmCC', 'base64');
let fake, web, browser;

before(async () => {
  fake = await startFakeSupabase();
  execFileSync('python3', ['tools/build_production.py'], { cwd: ROOT, stdio: 'ignore', env: {
    ...process.env, SUPABASE_URL: fake.url, SUPABASE_ANON_KEY: 'test-anon-key-abcdefghijkl', MRK_ALLOW_LOCAL_SUPABASE: '1',
  } });
  web = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', 'dist'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise(resolve => setTimeout(resolve, 800));
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  web?.kill();
  fake?.server.close();
  // Leave dist/ as a normal build without test settings.
  execFileSync('python3', ['tools/build_production.py'], { cwd: ROOT, stdio: 'ignore' });
});

async function page() {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: 'sl-SI' });
  const tab = await context.newPage();
  tab.on('dialog', dialog => dialog.accept());
  return tab;
}

async function signIn(tab, email, password = 'pravilno-geslo-123') {
  await tab.goto(SITE + '/admin/');
  await tab.fill('input[type=email]', email);
  await tab.fill('input[type=password]', password);
  await tab.click('button[type=submit]');
}

async function waitFor(check, label) {
  for (let i = 0; i < 100; i++) {
    if (check()) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.fail('Timed out: ' + label);
}

async function footerPhone(tab, url) {
  await tab.goto(url);
  await tab.waitForFunction(() => !document.documentElement.hasAttribute('data-mrk-loading'));
  await tab.waitForTimeout(500);
  return tab.locator('body').innerText();
}

test('editor cannot be opened without the administration page', async () => {
  const tab = await page();
  await tab.goto(SITE + '/admin/editor.html');
  await tab.waitForURL(SITE + '/admin/');
  await tab.getByText('Prijava v administracijo').waitFor();
});

test('wrong password and accounts without access are refused', async () => {
  const tab = await page();
  await signIn(tab, 'roman@example.test', 'napacno-geslo');
  await tab.getByText('Prijava ni uspela').waitFor();
  await signIn(tab, 'stranger@example.test');
  await tab.getByText('Ta račun nima dostopa do administracije.').waitFor();
  assert.equal(await tab.locator('iframe').count(), 0);
});

test('saved changes stay a draft until published', async () => {
  const tab = await page();
  await signIn(tab, 'roman@example.test');
  const editor = tab.frameLocator('iframe.mrk-frame');
  await editor.getByText('Uredite kontaktne podatke').click();
  await editor.locator('input[type=tel]').fill('+386 41 111 222');
  await editor.getByText('Shrani spremembe').click();
  await waitFor(() => fake.rows.draft.content.company?.phone === '+386 41 111 222', 'draft saved');
  await tab.locator('.mrk-status[data-state="dirty"]').waitFor();

  const visitor = await page();
  assert.doesNotMatch(await footerPhone(visitor, SITE + '/'), /41 111 222/);
  const preview = await tab.context().newPage();
  const previewText = await footerPhone(preview, SITE + '/?preview=draft');
  assert.match(previewText, /41 111 222/);
  assert.match(previewText, /Predogled osnutka/);
  const anonymousPreview = await footerPhone(visitor, SITE + '/?preview=draft');
  assert.doesNotMatch(anonymousPreview, /41 111 222/);

  await tab.locator('.mrk-bar .mrk-button').click();
  await tab.getByText('Objavljeno.').waitFor();
  assert.equal(fake.rows.published.content.company.phone, '+386 41 111 222');
  assert.match(await footerPhone(visitor, SITE + '/'), /41 111 222/);
  assert.match(await footerPhone(visitor, SITE + '/en/'), /41 111 222/);
});

test('gallery photos are stored as files and shown after publishing', async () => {
  const tab = await page();
  await signIn(tab, 'roman@example.test');
  const editor = tab.frameLocator('iframe.mrk-frame');
  await editor.getByText('Galerija').first().click();
  await editor.getByText('+ Dodaj fotografije').click();
  await editor.locator('input[type=file]').first().setInputFiles({ name: 'kopalnica.png', mimeType: 'image/png', buffer: PNG });
  const type = editor.locator('select');
  await type.selectOption({ index: 1 });
  const visible = editor.locator('input[type=checkbox]');
  if (!(await visible.isChecked())) await visible.check();
  await editor.getByRole('button', { name: 'Shrani', exact: true }).click();
  await waitFor(() => fake.rows.draft.content.projects?.length === 1, 'project saved');
  const [photo] = fake.rows.draft.content.projects[0].photos;
  assert.match(photo.url, new RegExp('^' + fake.url + '/storage/v1/object/public/media/[0-9a-f]{64}\\.(png|webp)$'));
  assert.equal(fake.files.size, 1);
  assert.doesNotMatch(JSON.stringify(fake.rows.draft.content), /data:image/);

  await tab.locator('.mrk-bar .mrk-button').click();
  await tab.getByText('Objavljeno.').waitFor();
  const visitor = await page();
  await visitor.goto(SITE + '/#sl/services');
  await visitor.waitForFunction(() => !document.documentElement.hasAttribute('data-mrk-loading'));
  await visitor.waitForTimeout(800);
  const sources = await visitor.locator('img').evaluateAll(images => images.map(image => image.src));
  assert.ok(sources.includes(photo.url), 'published photo is shown on the website');
});

test('a backup from the prototype can be imported and its photos are uploaded', async () => {
  const tab = await page();
  await signIn(tab, 'roman@example.test');
  const editor = tab.frameLocator('iframe.mrk-frame');
  await editor.getByText('Uvozi kopijo').waitFor();
  const dataUrl = 'data:image/png;base64,' + PNG.toString('base64');
  const backup = { format: 'mrk-demo', version: 1, site: {
    company: { phone: '+386 40 999 888' }, copyRevision: 2,
    projects: [{ id: 7, type: 'bath', published: true, photos: [{ url: dataUrl, name: 'a.png', altSl: '', altEn: '' }] }],
  } };
  await editor.locator('input[type=file]').last().setInputFiles({
    name: 'mr-keramika-zaloga.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
  });
  await waitFor(() => fake.rows.draft.content.company?.phone === '+386 40 999 888', 'backup restored');
  assert.doesNotMatch(JSON.stringify(fake.rows.draft.content), /data:image/);
  assert.equal(fake.rows.draft.content.projects[0].photos[0].url.startsWith(fake.url + '/storage/'), true);
});

test('signing out returns to the sign-in page', async () => {
  const tab = await page();
  await signIn(tab, 'roman@example.test');
  await tab.locator('.mrk-bar').getByText('Odjava').click();
  await tab.getByText('Prijava v administracijo').waitFor();
  await tab.reload();
  await tab.getByText('Prijava v administracijo').waitFor();
});
