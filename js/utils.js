/* FitZone utilities: formatting, dates (local time, never UTC), CSV, images. */
window.FZ = window.FZ || {};
(function (FZ) {
  const u = (FZ.u = {});
  const pad = (n, l = 2) => String(n).padStart(l, '0');

  u.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  u.num = (n) => { const x = Number(n); return Number.isFinite(x) ? x : 0; };
  u.sum = (arr, fn) => arr.reduce((t, x) => t + u.num(fn ? fn(x) : x), 0);
  u.clone = (o) => JSON.parse(JSON.stringify(o));
  u.debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  u.cmp = (a, b) => (typeof a === 'number' && typeof b === 'number') ? a - b : String(a ?? '').localeCompare(String(b ?? ''), undefined, { numeric: true, sensitivity: 'base' });
  u.groupBy = (arr, fn) => arr.reduce((m, x) => { const k = fn(x); (m[k] = m[k] || []).push(x); return m; }, {});
  u.emailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim());
  u.phoneOk = (s) => /^[0-9+\-\s()]{7,18}$/.test(String(s || '').trim()) && (String(s).match(/\d/g) || []).length >= 7;
  u.urlOk = (s) => !s || /^(https?:\/\/|data:image\/|assets\/|\.\.\/assets\/)/i.test(String(s).trim());

  /* ---- Dates: all ISO strings are LOCAL calendar dates ---- */
  u.iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  u.today = () => u.iso(new Date());
  u.parse = (iso) => { const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  u.addDays = (iso, n) => { const d = u.parse(iso); d.setDate(d.getDate() + Math.round(Number(n) || 0)); return u.iso(d); };
  u.diffDays = (a, b) => Math.round((u.parse(a) - u.parse(b)) / 86400000);
  u.nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  u.monthKey = (iso) => String(iso || '').slice(0, 7);
  u.monthStart = (iso = u.today()) => iso.slice(0, 7) + '-01';
  u.lastMonths = (n) => { const out = []; const d = new Date(); d.setDate(1); for (let i = n - 1; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(`${x.getFullYear()}-${pad(x.getMonth() + 1)}`); } return out; };
  u.monthLabel = (key) => { const [y, m] = key.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }); };
  u.inRange = (iso, from, to) => !!iso && (!from || iso >= from) && (!to || iso <= to);
  u.age = (dob) => { if (!dob) return ''; const t = new Date(), b = u.parse(dob); let a = t.getFullYear() - b.getFullYear(); if (t < new Date(t.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
  u.weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  u.todayDow = () => u.weekdays[(new Date().getDay() + 6) % 7];

  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  u.fmtDate = (iso) => {
    if (!iso) return '—';
    const d = u.parse(iso); if (isNaN(d)) return '—';
    const s = FZ.db && FZ.db.ready ? FZ.settings() : {};
    const dd = pad(d.getDate()), mm = pad(d.getMonth() + 1), y = d.getFullYear();
    switch (s.dateFormat) {
      case 'DD/MM/YYYY': return `${dd}/${mm}/${y}`;
      case 'MM/DD/YYYY': return `${mm}/${dd}/${y}`;
      case 'YYYY-MM-DD': return `${y}-${mm}-${dd}`;
      default: return `${d.getDate()} ${MON[d.getMonth()]} ${y}`;
    }
  };
  u.fmtTime = (t) => { if (!t) return '—'; const [h, m] = String(t).split(':').map(Number); if (isNaN(h)) return t; return `${((h + 11) % 12) + 1}:${pad(m || 0)} ${h >= 12 ? 'PM' : 'AM'}`; };
  u.fmtDateTime = (isoTs) => { if (!isoTs) return '—'; const d = new Date(isoTs); return isNaN(d) ? '—' : `${u.fmtDate(u.iso(d))}, ${u.fmtTime(`${pad(d.getHours())}:${pad(d.getMinutes())}`)}`; };
  u.money = (n) => {
    const cur = (FZ.db && FZ.db.ready ? FZ.settings().currency : 'PKR') || 'PKR';
    try { return new Intl.NumberFormat('en-PK', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(u.num(n)); }
    catch (e) { return `${cur} ${Math.round(u.num(n)).toLocaleString()}`; }
  };
  u.compact = (n) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(u.num(n));
  u.initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  u.avatar = (name) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 440"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1E293B"/><stop offset="1" stop-color="#0F172A"/></linearGradient></defs><rect width="400" height="440" fill="url(#g)"/><circle cx="330" cy="70" r="120" fill="#F97316" opacity=".18"/><text x="50%" y="52%" text-anchor="middle" dominant-baseline="middle" font-family="Arial Narrow,Arial,sans-serif" font-weight="800" font-size="150" fill="#F97316">${u.esc(u.initials(name))}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };
  u.placeholder = (label) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#1E293B"/><path d="M0 600 800 0V600Z" fill="#F97316" opacity=".14"/><text x="50%" y="50%" text-anchor="middle" font-family="Arial Narrow,Arial" font-weight="700" font-size="42" fill="#94A3B8">${u.esc(label || 'FitZone')}</text></svg>`);
  /* Use in <img onerror="FZ.u.imgFallback(this)"> so a dead image never shows a broken icon */
  u.imgFallback = (img) => { img.onerror = null; img.src = img.dataset.name ? u.avatar(img.dataset.name) : u.placeholder(img.alt); };

  u.pwStrength = (p) => { let s = 0; if (p.length >= 8) s++; if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++; return s; };

  /* Reads an image file and returns a resized JPEG/PNG data URL so LocalStorage stays small. */
  u.readImage = (file, maxPx = 600) => new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error('Please choose an image file (JPG, PNG or WebP).'));
    if (file.size > 6 * 1024 * 1024) return reject(new Error('Image is larger than 6 MB.'));
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('Could not read the file.'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file is not a valid image.'));
      img.onload = () => {
        const k = Math.min(1, maxPx / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.82));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });

  /* CSV with BOM for Excel, quote escaping and spreadsheet-formula protection. */
  u.csvCell = (v) => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s) && isNaN(Number(s))) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  u.csv = (filename, columns, rows) => {
    const head = columns.map((c) => u.csvCell(c.label)).join(',');
    const body = rows.map((r) => columns.map((c) => u.csvCell(typeof c.value === 'function' ? c.value(r) : r[c.key])).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + head + '\r\n' + body], { type: 'text/csv;charset=utf-8' });
    u.download(filename.replace(/(\.csv)?$/, '.csv'), blob);
  };
  u.download = (filename, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  u.printHTML = (html) => {
    let root = document.getElementById('print-root');
    if (!root) { root = document.createElement('div'); root.id = 'print-root'; document.body.appendChild(root); }
    root.innerHTML = html;
    const clean = () => { root.innerHTML = ''; window.removeEventListener('afterprint', clean); };
    window.addEventListener('afterprint', clean);
    setTimeout(() => window.print(), 120);
  };
  u.rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
})(window.FZ);
