// The editor and the preview use the same defaults and patch format.
const DEMO_DEFAULTS = /* @defaults */ {};
const SETTINGS_GROUPS = ['appearance', 'company', 'texts', 'sections', 'services'];
const SERVICE_NAME_LIMIT = 120;
const BACKUP_MAX_BYTES = 300_000_000;

function blockFileDrop(event) {
  if (event.dataTransfer?.types?.includes('Files')) event.preventDefault();
}

function validPhone(value) {
  return /^(?:\+|00)?[0-9]{7,15}$/.test(value.replace(/[\s().-]/g, ''));
}

function isCustomServiceKey(key) {
  return typeof key === 'string' && /^service-[0-9a-f]{16}$/.test(key);
}

function validServiceName(name) {
  return typeof name === 'string' && name.trim().length > 0 && name.trim().length <= SERVICE_NAME_LIMIT;
}

function validCustomService(service, key) {
  return !!service && service.key === key && validServiceName(service.sl) &&
    validServiceName(service.en) && typeof service.visible === 'boolean';
}

function demoSettings(site) {
  const byKey = new Map(DEMO_DEFAULTS.services.map(service => [service.key, service]));
  const saved = (Array.isArray(site.services) ? site.services : [])
    .filter(item => byKey.has(item?.key) || isCustomServiceKey(item?.key));
  const services = new Map(saved.map(item => {
    const defaults = byKey.get(item.key);
    const service = { ...defaults, ...item };
    if (defaults) {
      for (const lang of ['sl', 'en']) {
        if (typeof service[lang] === 'string' && !service[lang].trim()) service[lang] = defaults[lang];
      }
    }
    return [item.key, service];
  }));
  for (const [key, item] of byKey) if (!services.has(key)) services.set(key, { ...item });
  return {
    appearance: { ...DEMO_DEFAULTS.appearance, ...site.appearance },
    company: { ...DEMO_DEFAULTS.company, ...site.company },
    texts: {
      sl: { ...DEMO_DEFAULTS.texts.sl, ...site.texts?.sl },
      en: { ...DEMO_DEFAULTS.texts.en, ...site.texts?.en },
    },
    sections: { ...DEMO_DEFAULTS.sections, ...site.sections },
    services: [...services.values()],
  };
}

function sameValue(a, b) {
  return a === b || (a != null && b != null && typeof a === 'object' &&
    typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b));
}

function settingSlots(settings) {
  const slots = new Map();
  for (const group of ['appearance', 'company', 'sections']) {
    for (const key of Object.keys(DEMO_DEFAULTS[group])) slots.set(group + '.' + key, settings[group][key]);
  }
  for (const language of ['sl', 'en']) {
    for (const key of Object.keys(DEMO_DEFAULTS.texts[language])) {
      slots.set('texts.' + language + '.' + key, settings.texts[language][key]);
    }
  }
  slots.set('services.order', settings.services.map(item => item.key));
  for (const service of settings.services) {
    for (const key of ['sl', 'en', 'visible']) slots.set('services.' + service.key + '.' + key, service[key]);
  }
  return slots;
}

function settingsChanges(before, after, groups = SETTINGS_GROUPS) {
  const old = settingSlots(before);
  const priorServices = new Map(before.services.map(service => [service.key, service]));
  const result = [];
  const oldOrder = old.get('services.order');
  let expectedOrder = [...oldOrder];
  if (groups.includes('services')) {
    const existing = new Set(oldOrder);
    const kept = new Set(after.services.map(service => service.key));
    for (const service of before.services) {
      if (isCustomServiceKey(service.key) && !kept.has(service.key)) {
        result.push({ path: 'services.' + service.key, before: service, after: undefined });
      }
    }
    expectedOrder = expectedOrder.filter(key => kept.has(key) || !isCustomServiceKey(key));
    for (const service of after.services) {
      if (existing.has(service.key)) continue;
      result.push({ path: 'services.' + service.key, before: undefined, after: service });
      expectedOrder.push(service.key);
    }
  }
  for (const [path, value] of settingSlots(after)) {
    if (!groups.includes(path.split('.')[0]) || !old.has(path)) continue;
    const original = old.get(path);
    if (sameValue(value, path === 'services.order' ? expectedOrder : original)) continue;
    const [group, key] = path.split('.');
    const serviceBefore = group === 'services' && isCustomServiceKey(key) ? priorServices.get(key) : undefined;
    result.push({ path, before: original, after: value, ...(serviceBefore ? { serviceBefore } : {}) });
  }
  return result;
}

function overlaySettings(settings, changes, field = 'after') {
  const next = demoSettings(settings);
  let order;
  for (const change of changes) {
    const [group, key, child] = change.path.split('.');
    const value = change[field];
    if (group === 'services') {
      if (key === 'order') {
        order = value;
      } else if (child) {
        if (change.serviceBefore && isCustomServiceKey(key) && !next.services.some(item => item.key === key)) {
          next.services.push({ ...change.serviceBefore });
        }
        next.services = next.services.map(item => item.key === key ? { ...item, [child]: value } : item);
      } else if (value) {
        const service = { key, sl: value.sl, en: value.en, visible: value.visible };
        next.services = next.services.some(item => item.key === key)
          ? next.services.map(item => item.key === key ? service : item)
          : [...next.services, service];
      } else {
        next.services = next.services.filter(item => item.key !== key);
      }
    } else if (group === 'texts') {
      next.texts[key][child] = value;
    } else {
      next[group][key] = value;
    }
  }
  if (order) {
    const remaining = new Map(next.services.map(item => [item.key, item]));
    const ordered = [];
    for (const key of order) {
      if (remaining.has(key)) ordered.push(remaining.get(key));
      remaining.delete(key);
    }
    next.services = [...ordered, ...remaining.values()];
  }
  return next;
}

function validSetting(path, value, sample) {
  if (typeof value !== typeof sample) return false;
  if (typeof value !== 'string') return true;
  if (path.startsWith('appearance.')) return value === '' || validImageData(value);
  if (value.length > 20000) return false;
  if (['company.fb', 'company.ig', 'company.privacy'].includes(path) && value) {
    try { return ['http:', 'https:'].includes(new URL(value).protocol); }
    catch { return false; }
  }
  return true;
}

// Production admin: photos already stored in Supabase are kept as URLs.
const MEDIA_BASE = typeof globalThis.__mrkMediaBase === 'string' ? globalThis.__mrkMediaBase : '';

function validMediaUrl(value) {
  return !!MEDIA_BASE && typeof value === 'string' && value.startsWith(MEDIA_BASE) &&
    /^[0-9a-f]{64}\.(?:webp|jpg|png)$/.test(value.slice(MEDIA_BASE.length));
}

function validImageData(value) {
  if (validMediaUrl(value)) return true;
  return typeof value === 'string' && value.length <= 14_000_000 &&
    /^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/]+=*$/i.test(value);
}

function validProject(project, services) {
  return !!project && Number.isSafeInteger(project.id) && project.id > 0 &&
    services.some(item => item.key === project.type) &&
    typeof project.published === 'boolean' && Array.isArray(project.photos) &&
    project.photos.length > 0 && project.photos.length <= 60 &&
    project.photos.every(photo => photo && validImageData(photo.url) &&
      ['name', 'altSl', 'altEn'].every(key => photo[key] === undefined ||
        (typeof photo[key] === 'string' && photo[key].length <= 300)));
}

function cleanProject({ id, type, published, photos }) {
  return { id, type, published, photos: photos.map(({ url, name, altSl, altEn }) =>
    ({ url, name: name || '', altSl: altSl || '', altEn: altEn || '' })) };
}

function applyDemoPatch(site, data) {
  const settings = demoSettings(site);
  const slots = settingSlots(settings);
  const edits = data.edits || [];
  const change = data.project;
  if (!Array.isArray(edits)) return { error: 'saveFailed' };
  const services = new Map(settings.services.map(service => [service.key, service]));
  const serviceKeys = new Set(services.keys());
  const paths = new Set();
  let order;
  for (const edit of edits) {
    if (!edit || typeof edit.path !== 'string' || paths.has(edit.path)) return { error: 'saveFailed' };
    const { path, before, after } = edit;
    paths.add(path);
    const [group, key, child] = path.split('.');
    let current = slots.get(path);
    if (group === 'services' && !child && path === 'services.' + key && isCustomServiceKey(key)) {
      current = services.get(key);
      if (after === undefined) {
        if ((site.projects || []).some(project => project.type === key)) return { error: 'serviceInUse' };
        if (!current) continue;
        if (!before || ['sl', 'en', 'visible'].some(field => before[field] !== current[field])) {
          return { error: 'saveConflict' };
        }
        serviceKeys.delete(key);
        continue;
      }
      if (!validCustomService(after, key)) return { error: 'saveFailed' };
      serviceKeys.add(key);
    } else if (path === 'services.order') {
      if (!Array.isArray(after)) return { error: 'saveFailed' };
      order = after;
    } else if (group === 'services' && ['sl', 'en', 'visible'].includes(child) &&
        path === 'services.' + key + '.' + child && isCustomServiceKey(key) && !services.has(key)) {
      return { error: 'saveConflict' };
    } else if (!slots.has(path) || !validSetting(path, after, current) ||
        (/^services\.[^.]+\.(sl|en)$/.test(path) && !validServiceName(after)) ||
        (path === 'company.phone' && after.trim() && !validPhone(after))) {
      return { error: 'saveFailed' };
    }
    if (!sameValue(current, before) && !sameValue(current, after)) return { error: 'saveConflict' };
  }
  if (order && (order.length !== serviceKeys.size || new Set(order).size !== serviceKeys.size ||
      order.some(key => !serviceKeys.has(key)))) return { error: 'saveFailed' };
  const updated = overlaySettings(settings, edits);
  if (updated.services.some(service => isCustomServiceKey(service.key) &&
      !validCustomService(service, service.key))) return { error: 'saveFailed' };
  let projects = site.projects || [];
  if (change) {
    if (!Number.isSafeInteger(change.id) || (change.after &&
      (change.after.id !== change.id || !validProject(change.after, updated.services)))) {
      return { error: 'saveFailed' };
    }
    const current = projects.find(project => project.id === change.id);
    if (!sameValue(current, change.before) && !sameValue(current, change.after)) return { error: 'saveConflict' };
    const after = change.after && cleanProject(change.after);
    projects = after
      ? current ? projects.map(item => item.id === change.id ? after : item) : [...projects, after]
      : projects.filter(item => item.id !== change.id);
  }
  return { site: { ...site, ...updated, projects } };
}

function parseDemoBackup(data) {
  if (data?.format !== 'mrk-demo' || data.version !== 1 || !data.site ||
      !Array.isArray(data.site.projects)) return null;
  const settings = demoSettings(data.site);
  const baseline = demoSettings({});
  const slots = settingSlots(settings);
  for (const [path, sample] of settingSlots(baseline)) {
    if (path !== 'services.order' && !validSetting(path, slots.get(path), sample)) return null;
  }
  if (settings.services.some(service => isCustomServiceKey(service.key) &&
      !validCustomService(service, service.key))) return null;
  const ids = new Set();
  const projects = [];
  for (const item of data.site.projects) {
    if (!validProject(item, settings.services) || ids.has(item.id)) return null;
    ids.add(item.id);
    projects.push(cleanProject(item));
  }
  return { ...overlaySettings(baseline, settingsChanges(baseline, settings)),
    projects, galleryRevision: 1, copyRevision: data.site.copyRevision === 2 ? 2 : 1 };
}
