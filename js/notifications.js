/* Toasts and confirmation dialogs. */
window.FZ = window.FZ || {};
(function (FZ) {
  const ui = (FZ.ui = FZ.ui || {}); const esc = (s) => FZ.u.esc(s);
  const ICONS = { success: 'check-circle-2', error: 'alert-circle', warn: 'alert-triangle', info: 'info' };
  ui.toast = (msg, type = 'info', ms = 3800) => {
    let root = document.getElementById('toast-root');
    if (!root) { root = document.createElement('div'); root.id = 'toast-root'; root.setAttribute('aria-live', 'polite'); root.setAttribute('role', 'status'); document.body.appendChild(root); }
    const t = document.createElement('div'); t.className = 'toast ' + type;
    t.innerHTML = `<i data-lucide="${ICONS[type] || 'info'}" style="width:18px;height:18px;flex:none"></i><span>${esc(msg)}</span>`;
    root.appendChild(t); if (ui.icons) ui.icons();
    const kill = () => { t.style.transition = 'opacity .25s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 260); };
    setTimeout(kill, ms); t.addEventListener('click', kill);
    while (root.children.length > 4) root.firstChild.remove();
  };
  ui.confirm = (o) => new Promise((resolve) => {
    const prev = document.activeElement; const bd = document.createElement('div'); bd.className = 'modal-backdrop';
    bd.innerHTML = `<div class="modal sm" role="alertdialog" aria-modal="true" aria-labelledby="cf-t"><div class="modal-body"><div class="confirm-ico ${o.danger === false ? 'brand' : ''}"><i data-lucide="${o.icon || (o.danger === false ? 'help-circle' : 'trash-2')}"></i></div><h3 id="cf-t" style="font-family:var(--font-display);font-size:1.7rem;font-weight:800;line-height:1.05">${esc(o.title || 'Are you sure?')}</h3><p class="text-sm" style="color:var(--muted);margin-top:.5rem">${o.html ? o.message : esc(o.message || '')}</p></div><div class="modal-foot"><button class="btn btn-outline" data-v="0">${esc(o.cancelText || 'Cancel')}</button><button class="btn ${o.danger === false ? 'btn-primary' : 'btn-danger'}" data-v="1">${esc(o.confirmText || 'Confirm')}</button></div></div>`;
    document.body.appendChild(bd); if (ui.icons) ui.icons();
    const done = (v) => { document.removeEventListener('keydown', key, true); bd.remove(); if (prev && prev.focus) prev.focus(); resolve(v); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } if (e.key === 'Tab') { const b = bd.querySelectorAll('button'); const f = b[0], l = b[b.length - 1]; if (e.shiftKey && document.activeElement === f) { e.preventDefault(); l.focus(); } else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); } } };
    document.addEventListener('keydown', key, true);
    bd.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) done(b.dataset.v === '1'); else if (e.target === bd) done(false); });
    bd.querySelector('[data-v="0"]').focus();
  });
})(window.FZ);
