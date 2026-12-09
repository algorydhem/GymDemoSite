/* FitZone data layer: the ONLY module that touches localStorage. */
window.FZ = window.FZ || {};
(function (FZ) {
  const NS = 'fitzone_';
  const SCHEMA = 2; // bump to wipe incompatible data from older versions
  const KEYS = { members: 'members', plans: 'membership_plans', subscriptions: 'subscriptions', payments: 'payments', trainers: 'trainers', employees: 'employees', classes: 'classes', attendance: 'attendance', workouts: 'workout_plans', diets: 'diet_plans', equipment: 'equipment', expenses: 'expenses', inquiries: 'inquiries', content: 'website_content', settings: 'settings', users: 'users' };
  const OBJECTS = new Set(['content', 'settings']);
  // [prefix, first number, zero padding]
  const IDS = { members: ['FZ', 1001, 4], plans: ['PLN', 1, 3], subscriptions: ['SUB', 1, 4], payments: ['PAY', 1, 4], trainers: ['TR', 1, 3], employees: ['EMP', 1, 3], classes: ['CLS', 1, 3], attendance: ['ATT', 1, 5], workouts: ['WP', 1, 3], diets: ['DP', 1, 3], equipment: ['EQ', 1, 3], expenses: ['EXP', 1, 4], inquiries: ['INQ', 1, 4], users: ['USR', 1, 3], receipts: ['RCP', 1, 5] };
  const cache = {};
  const db = (FZ.db = { ready: false, KEYS, corrupt: [] });

  class ValidationError extends Error { constructor(errors) { super(Object.values(errors)[0] || 'Invalid data'); this.errors = errors; } }
  db.ValidationError = ValidationError;

  const emit = (collection) => document.dispatchEvent(new CustomEvent('fz:change', { detail: { collection } }));
  const rawGet = (k) => { try { return localStorage.getItem(NS + k); } catch (e) { return null; } };
  const rawSet = (k, v) => {
    try { localStorage.setItem(NS + k, v); }
    catch (e) { throw new Error(e && e.name === 'QuotaExceededError' ? 'Browser storage is full. Remove large images or export and reset your data.' : 'Browser storage is unavailable (private mode or blocked).'); }
  };

  function read(c) {
    if (cache[c]) return cache[c];
    const isObj = OBJECTS.has(c); const key = KEYS[c]; const raw = rawGet(key);
    let val = isObj ? {} : [];
    if (raw) {
      try {
        const p = JSON.parse(raw);
        if (isObj ? (p && typeof p === 'object' && !Array.isArray(p)) : Array.isArray(p)) val = p;
        else throw new Error('wrong type');
      } catch (e) {
        db.corrupt.push(c); console.warn('[FitZone] Corrupted data in', key, '— kept a backup and reset it.');
        try { rawSet('corrupt_' + key + '_' + Date.now(), raw); } catch (_) { /* ignore */ }
        write(c, val, true);
      }
    }
    return (cache[c] = val);
  }
  function write(c, val, silent) { cache[c] = val; rawSet(KEYS[c], JSON.stringify(val)); if (!silent) emit(c); }
  const copy = (o) => JSON.parse(JSON.stringify(o));

  /* ---- Reads ---- */
  db.all = (c) => copy(read(c));
  db.get = (c, id) => { const r = read(c).find((x) => x.id === id); return r ? copy(r) : null; };
  db.find = (c, fn) => db.all(c).filter(fn);
  db.count = (c) => read(c).length;
  db.obj = (c) => copy(read(c));

  /* ---- IDs (monotonic counters so a deleted ID is never reused) ---- */
  function meta() { try { return JSON.parse(rawGet('meta')) || {}; } catch (e) { return {}; } }
  db.nextId = (c) => {
    const [prefix, start, padN] = IDS[c] || [c.slice(0, 3).toUpperCase(), 1, 4];
    const m = meta(); m.counters = m.counters || {};
    let n = m.counters[prefix];
    if (!n) { n = start; (Array.isArray(read(c)) ? read(c) : []).forEach((r) => { const k = parseInt(String(r.id || '').replace(/\D/g, ''), 10); if (k >= n) n = k + 1; }); }
    m.counters[prefix] = n + 1; rawSet('meta', JSON.stringify(m));
    return `${prefix}-${String(n).padStart(padN, '0')}`;
  };

  /* ---- Validation rules per collection ---- */
  const U = () => FZ.u;
  const RULES = {
    members: { required: { name: 'Full name', phone: 'Phone number' }, unique: { phone: 'phone number', email: 'email address' }, check: (r) => { const e = {}; if (r.phone && !U().phoneOk(r.phone)) e.phone = 'Enter a valid phone number.'; if (r.email && !U().emailOk(r.email)) e.email = 'Enter a valid email address.'; return e; } },
    plans: { required: { name: 'Plan name' }, unique: { name: 'plan name' }, check: (r) => { const e = {}; if (!(U().num(r.duration) > 0)) e.duration = 'Duration must be at least 1 day.'; if (U().num(r.price) < 0) e.price = 'Price cannot be negative.'; return e; } },
    trainers: { required: { name: 'Full name', phone: 'Phone' }, unique: { email: 'email address' } },
    employees: { required: { name: 'Name', designation: 'Designation' }, unique: { email: 'email address' } },
    classes: { required: { name: 'Class name' }, check: (r) => { const e = {}; if (!(U().num(r.capacity) >= 1)) e.capacity = 'Capacity must be at least 1.'; if (r.startTime && r.endTime && r.endTime <= r.startTime) e.endTime = 'End time must be after start time.'; if (!(r.days || []).length) e.days = 'Select at least one day.'; return e; } },
    equipment: { required: { name: 'Equipment name' }, check: (r) => (U().num(r.quantity) < 1 ? { quantity: 'Quantity must be at least 1.' } : {}) },
    expenses: { required: { category: 'Category', date: 'Date' }, check: (r) => (!(U().num(r.amount) > 0) ? { amount: 'Amount must be greater than zero.' } : {}) },
    payments: { required: { memberId: 'Member', date: 'Payment date' } },
    inquiries: { required: { name: 'Name', message: 'Message' } },
    workouts: { required: { name: 'Plan name', memberId: 'Member' } },
    diets: { required: { name: 'Plan name', memberId: 'Member' } },
  };
  function validate(c, rec, all) {
    const rule = RULES[c]; if (!rule) return;
    const errors = {};
    Object.entries(rule.required || {}).forEach(([f, label]) => { if (rec[f] == null || String(rec[f]).trim() === '') errors[f] = `${label} is required.`; });
    const extra = rule.check ? rule.check(rec) : {}; Object.keys(extra).forEach((k) => { if (!errors[k]) errors[k] = extra[k]; });
    Object.entries(rule.unique || {}).forEach(([f, label]) => {
      const v = String(rec[f] || '').trim().toLowerCase(); if (!v || errors[f]) return;
      const dupe = all.find((x) => x.id !== rec.id && String(x[f] || '').trim().toLowerCase() === v);
      if (dupe) errors[f] = `A record with this ${label} already exists (${dupe.id}).`;
    });
    if (Object.keys(errors).length) throw new ValidationError(errors);
  }

  /* ---- Writes ---- */
  const stamp = () => new Date().toISOString();
  db.insert = (c, rec) => {
    const all = read(c).slice(); const r = Object.assign({}, rec);
    if (!r.id) r.id = db.nextId(c);
    validate(c, r, all);
    r.createdAt = r.createdAt || stamp();
    all.push(r); write(c, all); return copy(r);
  };
  db.update = (c, id, patch) => {
    const all = read(c).slice(); const i = all.findIndex((x) => x.id === id);
    if (i < 0) throw new Error(`${id} was not found.`);
    const r = Object.assign({}, all[i], patch, { id, updatedAt: stamp() });
    validate(c, r, all); all[i] = r; write(c, all); return copy(r);
  };
  db.remove = (c, id) => { const all = read(c); const n = all.filter((x) => x.id !== id); if (n.length === all.length) return false; write(c, n); return true; };
  db.removeWhere = (c, fn) => { const all = read(c); const n = all.filter((x) => !fn(x)); if (n.length !== all.length) write(c, n); return all.length - n.length; };
  db.save = (c, arr) => write(c, copy(arr));
  db.setObj = (c, o) => write(c, copy(o));
  db.patchObj = (c, patch) => write(c, Object.assign({}, read(c), copy(patch)));

  /* ---- Settings getter with defaults ---- */
  FZ.settings = () => Object.assign({ gymName: 'FitZone Gym', tagline: 'Stronger every day.', currency: 'PKR', dateFormat: 'DD MMM YYYY', theme: 'light', logo: '', dashboard: { alerts: true, charts: true, tables: true }, openingHours: [] }, read('settings'));

  /* ---- Backup / restore ---- */
  db.exportAll = () => ({ app: 'fitzone-gym', schema: SCHEMA, exportedAt: stamp(), data: Object.fromEntries(Object.keys(KEYS).map((c) => [KEYS[c], copy(read(c))])), counters: meta().counters || {} });
  db.importAll = (json) => {
    if (!json || json.app !== 'fitzone-gym' || typeof json.data !== 'object') throw new Error('This file is not a FitZone backup.');
    if (json.schema !== SCHEMA) throw new Error(`Backup schema ${json.schema} is not compatible with this version (${SCHEMA}).`);
    const next = {};
    Object.entries(KEYS).forEach(([c, key]) => {
      const v = json.data[key]; if (v === undefined) return;
      if (OBJECTS.has(c) ? !(v && typeof v === 'object' && !Array.isArray(v)) : !Array.isArray(v)) throw new Error(`Backup section "${key}" is damaged.`);
      next[c] = v;
    });
    Object.entries(next).forEach(([c, v]) => write(c, v, true));
    const m = meta(); m.counters = Object.assign({}, m.counters, json.counters || {}); rawSet('meta', JSON.stringify(m));
    Object.keys(next).forEach(emit);
  };
  db.restoreSample = () => { const s = FZ.seed.build(); Object.entries(s).forEach(([c, v]) => write(c, v, true)); rawSet('meta', JSON.stringify({ schema: SCHEMA, seededAt: stamp(), counters: FZ.seed.counters })); Object.keys(KEYS).forEach(emit); };
  db.clearOperational = () => { ['members', 'subscriptions', 'payments', 'attendance', 'workouts', 'diets', 'expenses', 'inquiries'].forEach((c) => write(c, [], true)); db.all('classes').forEach((cl) => db.update('classes', cl.id, { enrolled: [] })); Object.keys(KEYS).forEach(emit); };

  /* ---- Boot ---- */
  db.init = () => {
    if (db.ready) return;
    const m = meta();
    if (m.schema !== SCHEMA) { // first run, or data from an older/incompatible version
      Object.keys(localStorage).filter((k) => k.indexOf(NS) === 0 && k.indexOf('fitzone_session') !== 0).forEach((k) => localStorage.removeItem(k));
      Object.keys(cache).forEach((k) => delete cache[k]);
      db.ready = true; db.restoreSample();
    } else {
      db.ready = true;
      // guarantee every collection exists even if a key was removed manually
      Object.keys(KEYS).forEach((c) => { if (rawGet(KEYS[c]) === null) { const s = FZ.seed.build(); write(c, s[c], true); } });
    }
    window.addEventListener('storage', (e) => { if (e.key && e.key.indexOf(NS) === 0) { Object.keys(cache).forEach((k) => delete cache[k]); emit('*'); } });
  };
})(window.FZ);
