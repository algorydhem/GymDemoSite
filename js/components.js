/* Reusable UI: modal, forms + validation, data table, badges, charts. */
window.FZ = window.FZ || {};
(function (FZ) {
  const ui = (FZ.ui = FZ.ui || {}); const u = FZ.u; const esc = u.esc;
  let uid = 0;
  ui.icons = () => { try { if (window.lucide) window.lucide.createIcons(); } catch (e) { /* icons are decorative */ } };
  ui.icon = (name, cls = '') => `<i data-lucide="${name}" class="${cls}"></i>`;

  /* ---------- Badges ---------- */
  const TONES = { green: ['Active', 'Paid', 'Present', 'Available', 'Converted', 'Excellent', 'Good', 'Completed', 'Resolved'], yellow: ['Pending', 'Partial', 'Late', 'Suspended', 'Under Maintenance', 'Contacted', 'On Leave', 'Fair', 'Superseded'], blue: ['New', 'Interested', 'Renewal', 'Extension', 'Change'], red: ['Expired', 'Cancelled', 'Damaged', 'Rejected', 'Absent', 'Retired', 'Poor', 'Unpaid'] };
  ui.tone = (s) => Object.keys(TONES).find((t) => TONES[t].includes(s)) || '';
  ui.badge = (text, tone) => `<span class="badge ${tone || ''}">${esc(text)}</span>`;
  ui.status = (s) => ui.badge(s, ui.tone(s));
  ui.avatar = (name, img) => `<span class="avatar">${img ? `<img src="${esc(img)}" alt="" data-name="${esc(name)}" onerror="FZ.u.imgFallback(this)">` : esc(u.initials(name))}</span>`;
  ui.statCard = (o) => { const inner = `<div class="ico ${o.tone || ''}"><i data-lucide="${o.icon || 'activity'}"></i></div><div style="min-width:0"><div class="lbl">${esc(o.label)}</div><div class="val">${o.valueHTML || esc(o.value)}</div>${o.sub ? `<div class="sub">${esc(o.sub)}</div>` : ''}</div>`; return o.href ? `<a class="card stat" href="${o.href}" style="transition:border-color .15s" onmouseover="this.style.borderColor='var(--brand)'" onmouseout="this.style.borderColor=''">${inner}</a>` : `<div class="card stat">${inner}</div>`; };
  ui.empty = (o) => `<div class="empty"><div class="ico"><i data-lucide="${o.icon || 'inbox'}"></i></div><h4>${esc(o.title || 'Nothing here yet')}</h4><p class="text-sm" style="max-width:34ch">${esc(o.text || '')}</p>${o.actionHTML ? `<div style="margin-top:1rem">${o.actionHTML}</div>` : ''}</div>`;
  ui.skeleton = (n = 4) => Array.from({ length: n }, () => '<div class="skeleton" style="height:2.4rem;margin:.6rem 1.25rem"></div>').join('');
  ui.pageHead = (title, sub, actions) => `<div class="page-head"><div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div><div class="flex flex-wrap gap-2">${actions || ''}</div></div>`;
  ui.kv = (pairs) => `<dl class="kv">${pairs.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v === '' || v == null ? '<span style="color:var(--muted)">—</span>' : v}</dd>`).join('')}</dl>`;

  /* ---------- Modal ---------- */
  ui.modal = (o) => {
    const prev = document.activeElement; const bd = document.createElement('div'); bd.className = 'modal-backdrop';
    bd.innerHTML = `<div class="modal ${o.size || ''}" role="dialog" aria-modal="true" aria-label="${esc(o.title)}"><div class="modal-head"><h3>${esc(o.title)}</h3><button class="btn btn-ghost btn-icon" data-close aria-label="Close"><i data-lucide="x"></i></button></div><div class="modal-body"></div>${o.footer ? `<div class="modal-foot">${o.footer}</div>` : ''}</div>`;
    const body = bd.querySelector('.modal-body'); if (typeof o.body === 'string') body.innerHTML = o.body; else if (o.body) body.appendChild(o.body);
    document.body.appendChild(bd); document.body.style.overflow = 'hidden'; ui.icons();
    let down = null; let closed = false;
    const api = { el: bd, body, foot: bd.querySelector('.modal-foot'), close: () => { if (closed) return; closed = true; document.removeEventListener('keydown', key, true); bd.remove(); if (!document.querySelector('.modal-backdrop')) document.body.style.overflow = ''; if (prev && prev.focus && document.contains(prev)) prev.focus(); if (o.onClose) o.onClose(); } };
    const key = (e) => {
      if (bd !== [...document.querySelectorAll('.modal-backdrop')].pop()) return;
      if (e.key === 'Escape') { e.stopPropagation(); api.close(); }
      if (e.key === 'Tab') { const f = [...bd.querySelectorAll('a[href],button:not([disabled]),input:not([type=hidden]):not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    };
    document.addEventListener('keydown', key, true);
    bd.addEventListener('mousedown', (e) => { down = e.target; });
    bd.addEventListener('click', (e) => { if ((e.target === bd && down === bd) || e.target.closest('[data-close]')) api.close(); });
    const first = bd.querySelector('input:not([type=hidden]):not([readonly]),select,textarea'); setTimeout(() => (first || bd.querySelector('.btn-primary') || bd.querySelector('[data-close]')).focus(), 30);
    return api;
  };

  /* ---------- Forms ---------- */
  const optList = (f) => (f.options || []).map((o) => (typeof o === 'object' ? o : { value: o, label: o }));
  ui.fieldHTML = (f, val) => {
    const id = 'f_' + f.name + '_' + (f._u = f._u || ++uid); const t = f.type || 'text';
    let v = val !== undefined && val !== null ? val : (f.default !== undefined ? f.default : '');
    if (t === 'hidden') return `<input type="hidden" name="${f.name}" value="${esc(v)}">`;
    const req = f.required ? '<span class="req" aria-hidden="true">*</span>' : '';
    const span = f.span === 2 ? ' span-2' : '';
    const wrap = (ctl, label = true) => `<div class="field-group${span}" data-field="${f.name}">${label ? `<label class="field-label" for="${id}">${esc(f.label)}${req}</label>` : ''}${ctl}${f.help ? `<div class="field-help">${esc(f.help)}</div>` : ''}<div class="field-error" data-err="${f.name}" role="alert"></div></div>`;
    const common = `id="${id}" name="${f.name}" class="field"${f.required ? ' aria-required="true"' : ''}${f.readonly ? ' readonly' : ''}${f.disabled ? ' disabled' : ''}`;
    if (t === 'textarea') return wrap(`<textarea ${common} rows="${f.rows || 3}" placeholder="${esc(f.placeholder || '')}" maxlength="${f.maxlength || 2000}">${esc(v)}</textarea>`);
    if (t === 'select') { const opts = optList(f); return wrap(`<select ${common}>${f.required || f.placeholder ? `<option value="">${esc(f.placeholder || 'Select…')}</option>` : ''}${opts.map((o) => `<option value="${esc(o.value)}"${String(o.value) === String(v) ? ' selected' : ''}${o.disabled ? ' disabled' : ''}>${esc(o.label)}</option>`).join('')}</select>`); }
    if (t === 'checkbox') return `<div class="field-group${span}" data-field="${f.name}"><label class="check-row"><input type="checkbox" name="${f.name}" id="${id}"${v ? ' checked' : ''}> ${esc(f.label)}</label>${f.help ? `<div class="field-help">${esc(f.help)}</div>` : ''}</div>`;
    if (t === 'checkboxes') { const arr = Array.isArray(v) ? v : []; return `<div class="field-group${span}" data-field="${f.name}"><div class="field-label">${esc(f.label)}${req}</div><div class="flex flex-wrap gap-x-4 gap-y-2" data-checks="${f.name}">${optList(f).map((o) => `<label class="check-row"><input type="checkbox" name="${f.name}" value="${esc(o.value)}"${arr.includes(o.value) ? ' checked' : ''}> ${esc(o.label)}</label>`).join('')}</div><div class="field-error" data-err="${f.name}" role="alert"></div></div>`; }
    if (t === 'image') return wrap(`<div class="flex items-center gap-3" data-image="${f.name}"><div class="avatar" style="width:3.4rem;height:3.4rem;border-radius:12px" data-preview>${v ? `<img src="${esc(v)}" alt="">` : ''}</div><div class="flex-1" style="min-width:0"><input type="hidden" name="${f.name}" value="${esc(v)}"><input class="field" type="text" data-url placeholder="Paste an image URL, or upload below" value="${v && !String(v).startsWith('data:') ? esc(v) : ''}" aria-label="${esc(f.label)} URL"><div class="flex gap-2 mt-2"><label class="btn btn-outline btn-sm" style="cursor:pointer"><i data-lucide="upload"></i> Upload<input type="file" accept="image/*" data-file hidden></label><button type="button" class="btn btn-ghost btn-sm" data-clear>Remove</button></div></div></div>`);
    const attrs = { number: `step="${f.step || 'any'}"${f.min !== undefined ? ` min="${f.min}"` : ''}${f.max !== undefined ? ` max="${f.max}"` : ''}`, date: `${f.min ? ` min="${f.min}"` : ''}${f.max ? ` max="${f.max}"` : ''}` }[t] || '';
    return wrap(`<input ${common} type="${t === 'tel' ? 'tel' : t}" ${attrs} value="${esc(v)}" placeholder="${esc(f.placeholder || '')}"${f.maxlength ? ` maxlength="${f.maxlength}"` : ''}${t === 'tel' ? ' inputmode="tel" autocomplete="tel"' : ''}${t === 'email' ? ' autocomplete="email"' : ''}>`);
  };
  ui.formHTML = (fields, values = {}) => `<div class="form-grid">${fields.map((f) => ui.fieldHTML(f, values[f.name])).join('')}</div>`;
  ui.bindForm = (root) => {
    root.querySelectorAll('[data-image]').forEach((box) => {
      const hid = box.querySelector('input[type=hidden]'), url = box.querySelector('[data-url]'), prev = box.querySelector('[data-preview]');
      const show = (s) => { prev.innerHTML = s ? `<img src="${esc(s)}" alt="" onerror="this.remove()">` : ''; };
      url.addEventListener('input', () => { hid.value = url.value.trim(); show(hid.value); });
      box.querySelector('[data-file]').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { hid.value = await u.readImage(f, +(box.dataset.max || 700)); url.value = ''; url.placeholder = 'Uploaded image (replace by pasting a URL)'; show(hid.value); } catch (err) { ui.toast(err.message, 'error'); } e.target.value = ''; });
      box.querySelector('[data-clear]').addEventListener('click', () => { hid.value = ''; url.value = ''; show(''); });
    });
    ui.icons();
  };
  ui.showErrors = (form, errors) => {
    form.querySelectorAll('.field.invalid').forEach((e) => e.classList.remove('invalid'));
    form.querySelectorAll('[data-err]').forEach((e) => { e.textContent = ''; });
    let first = null;
    Object.entries(errors || {}).forEach(([k, msg]) => {
      const slot = form.querySelector(`[data-err="${k}"]`);
      if (slot) { slot.textContent = msg; const inp = form.querySelector(`[name="${k}"]`); if (inp) { inp.classList.add('invalid'); inp.setAttribute('aria-invalid', 'true'); first = first || inp; } }
      else { const g = form.querySelector('[data-err="_form"]'); if (g) g.textContent = msg; }
    });
    if (first && first.focus) first.focus();
  };
  ui.readForm = (form, fields) => {
    const values = {}, errors = {};
    fields.forEach((f) => {
      const t = f.type || 'text'; const els = form.querySelectorAll(`[name="${f.name}"]`); if (!els.length || f.skip) return;
      let v;
      if (t === 'checkbox') v = els[0].checked;
      else if (t === 'checkboxes') v = [...els].filter((e) => e.checked).map((e) => e.value);
      else { v = els[0].value; if (t !== 'textarea') v = v.trim(); if (t === 'number') v = v === '' ? '' : Number(v); }
      values[f.name] = v;
      const empty = v === '' || v == null || (Array.isArray(v) && !v.length);
      if (f.required && empty) { errors[f.name] = `${f.label} is required.`; return; }
      if (empty) return;
      if (t === 'email' && !u.emailOk(v)) errors[f.name] = 'Enter a valid email address, like name@example.com.';
      else if (t === 'tel' && !u.phoneOk(v)) errors[f.name] = 'Enter a valid phone number (digits, spaces, + or -).';
      else if (t === 'number') { if (isNaN(v)) errors[f.name] = 'Enter a number.'; else if (f.min !== undefined && v < f.min) errors[f.name] = `Must be ${f.min} or more.`; else if (f.max !== undefined && v > f.max) errors[f.name] = `Must be ${f.max} or less.`; }
      else if (t === 'date' && f.min && v < f.min) errors[f.name] = `Date cannot be before ${u.fmtDate(f.min)}.`;
      else if (t === 'date' && f.max && v > f.max) errors[f.name] = `Date cannot be after ${u.fmtDate(f.max)}.`;
      else if (t === 'url' && !u.urlOk(v)) errors[f.name] = 'Enter a link starting with http:// or https://.';
      else if (f.minlength && String(v).length < f.minlength) errors[f.name] = `Use at least ${f.minlength} characters.`;
      if (!errors[f.name] && f.validate) { const m = f.validate(v, values); if (m) errors[f.name] = m; }
    });
    return { values, errors };
  };
  ui.formModal = (o) => {
    const fid = 'fm' + (++uid);
    const m = ui.modal({ title: o.title, size: o.size, body: `<form id="${fid}" novalidate>${o.intro || ''}${ui.formHTML(o.fields, o.values || {})}${o.extra || ''}<div class="field-error" data-err="_form" role="alert" style="margin-top:.75rem"></div></form>`, footer: `<button type="button" class="btn btn-outline" data-close>Cancel</button><button type="submit" form="${fid}" class="btn btn-primary">${esc(o.submitText || 'Save')}</button>` });
    const form = m.el.querySelector('form'); ui.bindForm(form); if (o.onOpen) o.onOpen(form, m);
    let busy = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); if (busy) return;
      const { values, errors } = ui.readForm(form, o.fields); ui.showErrors(form, errors); if (Object.keys(errors).length) return;
      const btn = m.el.querySelector('button[type=submit]'); busy = true; btn.disabled = true;
      try { const r = await o.onSubmit(values, m, form); if (r !== false) m.close(); }
      catch (err) { if (err && err.errors) ui.showErrors(form, err.errors); else { ui.showErrors(form, { _: (err && err.message) || 'Something went wrong. Please try again.' }); console.error(err); } }
      finally { busy = false; btn.disabled = false; }
    });
    return m;
  };

  /* ---------- Data table: search, filter, sort, paginate, export ---------- */
  ui.table = (el, cfg) => {
    const S = { q: cfg.initialSearch || '', filters: Object.assign({}, cfg.initialFilters), sort: cfg.defaultSort || null, page: 1, size: cfg.pageSize || 10 };
    const cols = cfg.columns; const rid = cfg.rowId || ((r) => r.id); const tid = 't' + (++uid);
    const filters = cfg.filters || [];
    el.innerHTML = `<div class="toolbar">${cfg.search === false ? '' : `<div class="search-box"><i data-lucide="search"></i><input class="field" type="search" placeholder="${esc(cfg.searchPlaceholder || 'Search…')}" aria-label="Search" value="${esc(S.q)}"></div>`}${filters.map((f) => `<select class="field" style="width:auto;max-width:200px" data-filter="${f.id}" aria-label="${esc(f.label)}"><option value="">${esc(f.allLabel || 'All ' + f.label.toLowerCase())}</option>${f.options.map((o) => { o = typeof o === 'object' ? o : { value: o, label: o }; return `<option value="${esc(o.value)}"${String(S.filters[f.id]) === String(o.value) ? ' selected' : ''}>${esc(o.label)}</option>`; }).join('')}</select>`).join('')}<div style="flex:1"></div>${cfg.toolbar || ''}${cfg.exportName ? `<button class="btn btn-outline btn-sm" data-export><i data-lucide="download"></i> Export CSV</button>` : ''}</div><div class="table-wrap"><table class="tbl" id="${tid}"><caption class="sr-only" style="position:absolute;left:-999px">${esc(cfg.caption || 'Data table')}</caption><thead></thead><tbody></tbody></table></div><div class="pager"></div>`;
    const $ = (s) => el.querySelector(s); const tbody = $('tbody'), thead = $('thead'), pager = $('.pager');
    const text = (r) => (cfg.searchText ? cfg.searchText(r) : cols.map((c) => (c.value ? c.value(r) : r[c.key])).join(' ')).toString().toLowerCase();
    let all = [];
    const filtered = () => {
      let rows = all.slice(); const toks = S.q.toLowerCase().split(/\s+/).filter(Boolean);
      if (toks.length) rows = rows.filter((r) => { const t = text(r); return toks.every((k) => t.includes(k)); });
      filters.forEach((f) => { const v = S.filters[f.id]; if (v !== undefined && v !== '') rows = rows.filter((r) => (f.fn ? f.fn(r, v) : String(r[f.key || f.id]) === String(v))); });
      if (S.sort) { const c = cols.find((x) => x.key === S.sort.key); if (c) { const g = c.value || ((r) => r[c.key]); rows.sort((a, b) => u.cmp(g(a), g(b)) * (S.sort.dir === 'desc' ? -1 : 1)); } }
      return rows;
    };
    const actionsHTML = (r) => { if (!cfg.actions) return ''; const list = typeof cfg.actions === 'function' ? cfg.actions(r) : cfg.actions.filter((a) => !a.show || a.show(r)); return `<div class="tbl-actions">${list.map((a) => `<button class="btn btn-ghost btn-icon" data-act="${a.id}" data-id="${esc(rid(r))}" title="${esc(a.label)}" aria-label="${esc(a.label)}" ${a.tone === 'danger' ? 'style="color:var(--bad)"' : ''}><i data-lucide="${a.icon}"></i></button>`).join('')}</div>`; };
    function draw() {
      all = cfg.getRows();
      thead.innerHTML = `<tr>${cols.map((c) => { const sortable = c.sortable !== false && c.key; const on = S.sort && S.sort.key === c.key; return `<th class="${sortable ? 'sortable' : ''} ${c.num ? 'num' : ''}" ${sortable ? `data-sort="${c.key}" tabindex="0" aria-sort="${on ? (S.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}"` : ''}>${esc(c.label)}${on ? `<span class="sort-ind">${S.sort.dir === 'asc' ? '▲' : '▼'}</span>` : ''}</th>`; }).join('')}${cfg.actions ? '<th class="num" style="width:1%">Actions</th>' : ''}</tr>`;
      const rows = filtered(); const pages = Math.max(1, Math.ceil(rows.length / S.size)); S.page = Math.min(S.page, pages);
      const slice = rows.slice((S.page - 1) * S.size, S.page * S.size);
      if (!slice.length) {
        const filteredOut = all.length && rows.length === 0;
        tbody.innerHTML = `<tr><td colspan="${cols.length + (cfg.actions ? 1 : 0)}" style="padding:0;white-space:normal">${ui.empty({ icon: filteredOut ? 'search-x' : (cfg.emptyIcon || 'inbox'), title: filteredOut ? 'No matching records' : (cfg.emptyTitle || 'No records yet'), text: filteredOut ? 'Try a different search or clear the filters.' : (cfg.emptyText || ''), actionHTML: filteredOut ? '<button class="btn btn-outline btn-sm" data-clear-filters>Clear filters</button>' : (cfg.emptyAction || '') })}</td></tr>`;
      } else {
        tbody.innerHTML = slice.map((r) => `<tr${cfg.rowClass ? ` class="${cfg.rowClass(r)}"` : ''}>${cols.map((c) => `<td class="${c.wrap ? 'wrap ' : ''}${c.num ? 'num' : ''}">${c.render ? c.render(r) : esc(r[c.key] ?? '—')}</td>`).join('')}${cfg.actions ? `<td>${actionsHTML(r)}</td>` : ''}</tr>`).join('');
      }
      const from = rows.length ? (S.page - 1) * S.size + 1 : 0, to = Math.min(rows.length, S.page * S.size);
      let btns = ''; const win = new Set([1, pages, S.page - 1, S.page, S.page + 1].filter((p) => p >= 1 && p <= pages)); let last = 0;
      [...win].sort((a, b) => a - b).forEach((p) => { if (p - last > 1) btns += '<span style="padding:0 .2rem">…</span>'; btns += `<button data-page="${p}" class="${p === S.page ? 'on' : ''}" aria-label="Page ${p}"${p === S.page ? ' aria-current="page"' : ''}>${p}</button>`; last = p; });
      pager.innerHTML = `<div>${rows.length ? `Showing ${from}–${to} of ${rows.length}${rows.length !== all.length ? ` (filtered from ${all.length})` : ''}` : `${all.length} records`}</div>${pages > 1 ? `<div class="pages"><button data-page="${S.page - 1}" ${S.page === 1 ? 'disabled' : ''} aria-label="Previous page">‹</button>${btns}<button data-page="${S.page + 1}" ${S.page === pages ? 'disabled' : ''} aria-label="Next page">›</button></div>` : ''}`;
      ui.icons(); if (cfg.onDraw) cfg.onDraw(rows, all);
    }
    const inp = $('input[type=search]'); if (inp) inp.addEventListener('input', u.debounce(() => { S.q = inp.value; S.page = 1; draw(); }, 180));
    el.querySelectorAll('[data-filter]').forEach((s) => s.addEventListener('change', () => { S.filters[s.dataset.filter] = s.value; S.page = 1; draw(); }));
    thead.addEventListener('click', (e) => { const th = e.target.closest('[data-sort]'); if (!th) return; const k = th.dataset.sort; S.sort = S.sort && S.sort.key === k ? { key: k, dir: S.sort.dir === 'asc' ? 'desc' : 'asc' } : { key: k, dir: 'asc' }; draw(); });
    thead.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.sort) e.target.click(); });
    pager.addEventListener('click', (e) => { const b = e.target.closest('[data-page]'); if (b && !b.disabled) { S.page = +b.dataset.page; draw(); el.scrollIntoView({ block: 'nearest' }); } });
    tbody.addEventListener('click', (e) => {
      if (e.target.closest('[data-clear-filters]')) { S.q = ''; S.filters = {}; if (inp) inp.value = ''; el.querySelectorAll('[data-filter]').forEach((s) => { s.value = ''; }); draw(); return; }
      const b = e.target.closest('[data-act]'); if (!b) return; const row = all.find((r) => String(rid(r)) === b.dataset.id); if (row && cfg.onAction) cfg.onAction(b.dataset.act, row);
    });
    const ex = $('[data-export]'); if (ex) ex.addEventListener('click', () => { const rows = filtered(); if (!rows.length) return ui.toast('There is nothing to export for the current filters.', 'warn'); u.csv(cfg.exportName + '-' + u.today(), cols.filter((c) => c.export !== false && c.label).map((c) => ({ label: c.label, value: c.csv || c.value || ((r) => r[c.key]) })), rows); ui.toast(`Exported ${rows.length} row${rows.length > 1 ? 's' : ''} to CSV.`, 'success'); });
    if (cfg.skeleton !== false) { tbody.innerHTML = `<tr><td colspan="${cols.length + 1}" style="padding:.5rem 0">${ui.skeleton(4)}</td></tr>`; thead.innerHTML = ''; setTimeout(draw, 160); } else draw();
    return { refresh: draw, rows: filtered, setFilter: (id, v) => { S.filters[id] = v; const s = el.querySelector(`[data-filter="${id}"]`); if (s) s.value = v; S.page = 1; draw(); }, setSearch: (q) => { S.q = q; if (inp) inp.value = q; S.page = 1; draw(); } };
  };

  /* ---------- Tabs ---------- */
  ui.tabs = (el, tabs, onChange, active) => {
    let cur = active || tabs[0].id;
    const draw = () => { el.innerHTML = tabs.map((t) => `<button class="tab ${t.id === cur ? 'on' : ''}" data-tab="${t.id}" role="tab" aria-selected="${t.id === cur}">${esc(t.label)}</button>`).join(''); };
    el.classList.add('tabs'); el.setAttribute('role', 'tablist'); draw();
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; cur = b.dataset.tab; draw(); onChange(cur); });
    return { set: (id) => { cur = id; draw(); onChange(id); } };
  };

  /* ---------- Charts ---------- */
  ui.PALETTE = ['#F97316', '#111827', '#0EA5E9', '#22C55E', '#EAB308', '#A855F7', '#EF4444', '#64748B'];
  ui.chartBox = (id, h = 260) => `<div style="position:relative;height:${h}px"><canvas id="${id}"></canvas></div>`;
  ui.charts = {};
  ui.chart = (id, config) => {
    const el = document.getElementById(id); if (!el) return;
    if (!window.Chart) { el.parentElement.innerHTML = ui.empty({ icon: 'wifi-off', title: 'Chart unavailable', text: 'Chart.js could not be loaded. Check your internet connection.' }); return; }
    if (ui.charts[id]) ui.charts[id].destroy();
    const css = getComputedStyle(document.documentElement);
    Chart.defaults.color = css.getPropertyValue('--muted').trim() || '#64748B'; Chart.defaults.borderColor = css.getPropertyValue('--line').trim() || '#E2E8F0'; Chart.defaults.font.family = css.getPropertyValue('--font-body');
    config.options = Object.assign({ responsive: true, maintainAspectRatio: false }, config.options);
    ui.charts[id] = new Chart(el, config); return ui.charts[id];
  };
  ui.money = (v) => u.compact(v);
})(window.FZ);
