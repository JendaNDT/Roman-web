import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../src/demo-model.js', import.meta.url), 'utf8');
const defaults = readFileSync(new URL('../src/defaults.json', import.meta.url), 'utf8');
const { demoSettings, settingsChanges, overlaySettings, applyDemoPatch, parseDemoBackup } = runInNewContext(
  source.replace('/* @defaults */ {}', defaults) +
  '\n;({demoSettings, settingsChanges, overlaySettings, applyDemoPatch, parseDemoBackup})', { URL },
);

const fresh = () => ({ ...demoSettings({}), projects: [] });
const edit = (site, group, field, value) =>
  settingsChanges(site, { ...site, [group]: { ...site[group], [field]: value } });
const project = id => ({
  id, type: 'bath', published: false,
  photos: [{ url: 'data:image/png;base64,iVBORw0KGgo=', name: 'example.png', altEn: 'Bathroom' }],
});

test('changes from two tabs in the same settings group are merged', () => {
  const before = fresh();
  const phone = edit(before, 'company', 'phone', '+386 40 123 456');
  const email = edit(before, 'company', 'email', 'demo@example.test');
  const first = applyDemoPatch(before, { edits: phone }).site;
  const second = applyDemoPatch(first, { edits: email }).site;
  assert.equal(second.company.phone, '+386 40 123 456');
  assert.equal(second.company.email, 'demo@example.test');
});

test('the second write to the same field reports a conflict', () => {
  const before = fresh();
  const phone = edit(before, 'company', 'phone', '+386 40 123 456');
  const different = edit(before, 'company', 'phone', '+386 40 000 001');
  const first = applyDemoPatch(before, { edits: phone }).site;
  assert.equal(applyDemoPatch(first, { edits: different }).error, 'saveConflict');
  assert.ok(applyDemoPatch(first, { edits: phone }).site);
});

test('distinct gallery uploads are kept and simultaneous editing is detected', () => {
  const first = applyDemoPatch(fresh(), { project: { id: 1, after: project(1) } }).site;
  const second = applyDemoPatch(first, { project: { id: 2, after: project(2) } }).site;
  assert.deepEqual(Array.from(second.projects, item => item.id), [1, 2]);
  const before = second.projects[0];
  const changed = applyDemoPatch(second, { project: { id: 1, before, after: { ...before, published: true } } }).site;
  assert.equal(applyDemoPatch(changed, { project: { id: 1, before } }).error, 'saveConflict');
});

test('backup restores both language fields, descriptions and draft status', () => {
  const site = fresh();
  site.texts.sl.about = 'Primer';
  site.texts.en.about = 'Example';
  site.projects.push(project(1));
  const backup = { format: 'mrk-demo', version: 1, site };
  const imported = parseDemoBackup(backup);
  assert.equal(imported.texts.sl.about, 'Primer');
  assert.equal(imported.texts.en.about, 'Example');
  assert.equal(imported.projects[0].photos[0].altEn, 'Bathroom');
  assert.equal(imported.projects[0].published, false);
  site.company.privacy = 'javascript:alert(1)';
  assert.equal(parseDemoBackup(backup), null);
});

const customService = key => ({ key, sl: 'Talno ogrevanje', en: 'Underfloor heating', visible: true });
const serviceKeys = site => Array.from(site.services, service => service.key);

test('adding services in two tabs preserves both services and the defaults', () => {
  const before = fresh();
  const first = customService('service-0000000000000001');
  const second = customService('service-0000000000000002');
  const add = service => settingsChanges(before, { ...before, services: [...before.services, service] });
  const saved = applyDemoPatch(before, { edits: add(first) }).site;
  const merged = applyDemoPatch(saved, { edits: add(second) }).site;
  assert.deepEqual(serviceKeys(merged), [...serviceKeys(before), first.key, second.key]);
});

test('a new service can be reordered, used in the gallery and restored from backup', () => {
  const before = fresh();
  const service = customService('service-0000000000000001');
  const edits = settingsChanges(before, { ...before, services: [service, ...before.services] });
  const draft = overlaySettings(before, edits);
  assert.equal(draft.services[0].key, service.key);
  assert.deepEqual(serviceKeys(overlaySettings(draft, edits, 'before')), serviceKeys(before));
  const saved = applyDemoPatch(before, { edits }).site;
  const after = applyDemoPatch(saved, { project: { id: 1, after: { ...project(1), type: service.key } } }).site;
  const restored = parseDemoBackup({ format: 'mrk-demo', version: 1, site: after });
  assert.deepEqual(serviceKeys(restored), [service.key, ...serviceKeys(before)]);
  assert.equal(restored.services[0].en, service.en);
  assert.equal(restored.projects[0].type, service.key);
});

test('a blank translation or an order that drops an existing service cannot be saved', () => {
  const before = fresh();
  const service = { ...customService('service-0000000000000001'), en: '  ' };
  const edits = settingsChanges(before, { ...before, services: [...before.services, service] });
  assert.equal(applyDemoPatch(before, { edits }).error, 'saveFailed');
  const order = { path: 'services.order', before: serviceKeys(before), after: serviceKeys(before).slice(1) };
  assert.equal(applyDemoPatch(before, { edits: [order] }).error, 'saveFailed');
});

test('custom service deletion keeps defaults and is refused when photos use it', () => {
  const before = fresh();
  const service = customService('service-0000000000000001');
  const site = { ...before, services: [...before.services, service] };
  const edits = settingsChanges(site, before);
  const removed = applyDemoPatch(site, { edits }).site;
  assert.deepEqual(serviceKeys(removed), serviceKeys(before));
  assert.deepEqual(serviceKeys(applyDemoPatch(removed, { edits }).site), serviceKeys(before));
  const inUse = { ...site, projects: [{ ...project(1), type: service.key }] };
  assert.equal(applyDemoPatch(inUse, { edits }).error, 'serviceInUse');
});

test('a simultaneous service edit and deletion surface a conflict and preserve the draft', () => {
  const before = fresh();
  const service = customService('service-0000000000000001');
  const site = { ...before, services: [...before.services, service] };
  const renamed = { ...site, services: [...before.services, { ...service, en: 'Heating' }] };
  const editName = settingsChanges(site, renamed);
  const remove = settingsChanges(site, before);
  assert.equal(applyDemoPatch(renamed, { edits: remove }).error, 'saveConflict');
  assert.equal(applyDemoPatch(before, { edits: editName }).error, 'saveConflict');
  assert.equal(overlaySettings(before, editName).services.at(-1).en, 'Heating');
});

test('backups restore more than 120 groups and preserve older settings', () => {
  const site = fresh();
  delete site.company.areaEn;
  site.services.find(service => service.key === 'bath').en = '';
  site.projects = Array.from({ length: 121 }, (_, index) => project(index + 1));
  const restored = parseDemoBackup({ format: 'mrk-demo', version: 1, site });
  assert.equal(restored.projects.length, 121);
  assert.equal(restored.company.areaEn, 'Gorenjska region');
  assert.equal(restored.services.find(service => service.key === 'bath').en, 'Bathroom renovations');
});
