/* Admin shell: sidebar, topbar, search, notifications, theme, page bootstrap. */
window.FZ = window.FZ || {};
(function (FZ) {
  const u = FZ.u, ui = FZ.ui, A = FZ.auth; const esc = u.esc;
  const admin = (FZ.admin = {});
  const $ = (s, r = document) => r.querySelector(s);

  admin.logoHTML = (s) => (s.logo ? `<span class="logo-mark"><img src="${esc(s.logo)}" alt=""></span>` : `<span class="logo-mark">${esc((s.gymName || 'F')[0])}</span>`);

  function applyTheme(t) { document.documentElement.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light'); }

  function mount(pageId) {
    const s = FZ.settings(); const me = A.current(); applyTheme(s.theme);
    const content = document.getElementById('page'); const frag = document.createDocumentFragment(); while (content.firstChild) frag.appendChild(content.firstChild);
    const nav = A.NAV.filter((n) => A.canView(n.id)); let group = '';
    const navHTML = nav.map((n) => { const head = n.g && n.g !== group ? (group = n.g, `<div class="side-group">${n.g}</div>`) : ''; return `${head}<a class="side-link ${n.id === pageId || (pageId === 'member-detail' && n.id === 'members') ? 'active' : ''}" href="${n.id}.html"${n.id === pageId ? ' aria-current="page"' : ''}><i data-lucide="${n.icon}"></i><span>${n.label}</span></a>`; }).join('');
    document.body.innerHTML = `<a class="skip-link" href="#main">Skip to content</a>
    <div class="admin-shell">
      <aside class="sidebar" id="sidebar" aria-label="Main navigation">
        <div class="flex items-center gap-3" style="padding:1.1rem 1.1rem .6rem">${admin.logoHTML(s)}<div style="min-width:0"><div class="display" style="font-size:1.45rem;color:#fff;line-height:1">${esc(s.gymName)}</div><div style="font-size:.72rem;color:#64748B">Management console</div></div></div>
        <nav class="side-nav">${navHTML}</nav>
        <div style="padding:.8rem;border-top:1px solid rgba(255,255,255,.08)"><div class="flex items-center gap-3" style="padding:.4rem .5rem">${ui.avatar(me.name)}<div style="min-width:0;flex:1"><div style="color:#fff;font-weight:700;font-size:.85rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(me.name)}</div><div style="font-size:.72rem;color:#94A3B8">${esc(me.role)}</div></div></div>
        <button class="side-link w-full" id="logout" style="width:100%;margin-top:.3rem"><i data-lucide="log-out"></i><span>Logout</span></button></div>
      </aside>
      <div class="sidebar-scrim" id="scrim" hidden></div>
      <div class="admin-main">
        <header class="topbar">
          <button class="btn btn-ghost btn-icon lg:hidden" id="menu-btn" aria-label="Open navigation" aria-controls="sidebar"><i data-lucide="menu"></i></button>
          <div class="search-box" style="max-width:420px;position:relative"><i data-lucide="search"></i><input class="field" id="gsearch" type="search" placeholder="Search members, trainers…  ( / )" aria-label="Global search" autocomplete="off"><div class="card dropdown" id="gresults" hidden style="left:0;right:auto;width:min(420px,92vw)"></div></div>
          <div style="flex:1"></div>
          <span class="hidden md:inline text-sm" style="color:var(--muted)">${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          <a class="btn btn-ghost btn-icon" href="../index.html" target="_blank" rel="noopener" title="View public website" aria-label="View public website"><i data-lucide="external-link"></i></a>
          <button class="btn btn-ghost btn-icon" id="theme-btn" title="Toggle dark mode" aria-label="Toggle dark mode"><i data-lucide="moon"></i></button>
          <div style="position:relative"><button class="btn btn-ghost btn-icon" id="bell" aria-label="Notifications" aria-haspopup="true" style="position:relative"><i data-lucide="bell"></i><span id="bell-n" style="position:absolute;top:-2px;right:-2px;background:var(--brand);color:#fff;border-radius:99px;font-size:.62rem;font-weight:800;padding:0 .35rem;min-width:1.05rem;text-align:center" hidden></span></button><div class="card dropdown" id="bell-menu" hidden></div></div>
        </header>
        <main class="page" id="main" tabindex="-1"></main>
      </div>
    </div>`;
    const main = $('#main'); main.appendChild(frag);
    const side = $('#sidebar'), scrim = $('#scrim');
    const openNav = (o) => { side.classList.toggle('open', o); scrim.hidden = !o; };
    $('#menu-btn').addEventListener('click', () => openNav(true)); scrim.addEventListener('click', () => openNav(false));
    side.addEventListener('click', (e) => { if (e.target.closest('a')) openNav(false); });
    $('#logout').addEventListener('click', async () => { if (await ui.confirm({ title: 'Log out?', message: 'You will need to sign in again to continue.', confirmText: 'Log out', danger: false, icon: 'log-out' })) A.logout(); });
    $('#theme-btn').addEventListener('click', () => { const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; applyTheme(t); FZ.db.patchObj('settings', { theme: t }); Object.values(ui.charts).forEach((c) => c.destroy()); document.dispatchEvent(new CustomEvent('fz:theme')); });
    // Notifications
    const bellMenu = $('#bell-menu'), bellN = $('#bell-n');
    const drawBell = () => { const n = FZ.biz.notifications().filter((x) => A.canView(x.href.split('.html')[0])); bellN.hidden = !n.length; bellN.textContent = n.length; bellMenu.innerHTML = `<div class="panel-head"><span class="panel-title">Notifications</span></div>${n.length ? n.map((x) => `<a href="${x.href}" class="flex items-start gap-3" style="padding:.7rem 1.1rem;border-top:1px solid var(--line)"><span class="badge ${x.tone}" style="padding:.4rem"><i data-lucide="${x.icon}" style="width:15px;height:15px"></i></span><span class="text-sm" style="font-weight:600">${esc(x.title)}</span></a>`).join('') : ui.empty({ icon: 'check-check', title: 'All caught up', text: 'Nothing needs your attention.' })}`; ui.icons(); };
    drawBell(); $('#bell').addEventListener('click', (e) => { e.stopPropagation(); bellMenu.hidden = !bellMenu.hidden; $('#gresults').hidden = true; });
    document.addEventListener('click', (e) => { if (!e.target.closest('#bell-menu') && !e.target.closest('#gsearch') && !e.target.closest('#gresults')) { bellMenu.hidden = true; $('#gresults').hidden = true; } });
    document.addEventListener('fz:change', drawBell);
    // Global search
    const gs = $('#gsearch'), gr = $('#gresults');
    gs.addEventListener('input', u.debounce(() => {
      const q = gs.value.trim().toLowerCase(); if (q.length < 2) { gr.hidden = true; return; }
      const mem = A.canView('members') ? FZ.db.all('members').filter((m) => `${m.name} ${m.id} ${m.phone} ${m.email}`.toLowerCase().includes(q)).slice(0, 6) : [];
      const tr = A.canView('trainers') ? FZ.db.all('trainers').filter((t) => t.name.toLowerCase().includes(q)).slice(0, 3) : [];
      gr.innerHTML = mem.length + tr.length ? [...mem.map((m) => `<a href="member-detail.html?id=${m.id}" class="flex items-center gap-3" style="padding:.6rem 1rem;border-top:1px solid var(--line)">${ui.avatar(m.name)}<span><b class="text-sm">${esc(m.name)}</b><br><span class="text-xs" style="color:var(--muted)">${m.id} · ${esc(m.planName || '')} · ${FZ.biz.memberStatus(m)}</span></span></a>`), ...tr.map((t) => `<a href="trainers.html" class="flex items-center gap-3" style="padding:.6rem 1rem;border-top:1px solid var(--line)">${ui.avatar(t.name, t.image)}<span><b class="text-sm">${esc(t.name)}</b><br><span class="text-xs" style="color:var(--muted)">Trainer · ${esc(t.specialization)}</span></span></a>`)].join('') : `<div style="padding:1rem;color:var(--muted)" class="text-sm">No results for “${esc(gs.value)}”.</div>`;
      gr.hidden = false; bellMenu.hidden = true; ui.icons();
    }, 160));
    document.addEventListener('keydown', (e) => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); gs.focus(); } if (e.key === 'Escape') { openNav(false); bellMenu.hidden = true; gr.hidden = true; } });
    ui.icons();
    return main;
  }

  /* Every admin page calls FZ.admin.page(id, fn) */
  admin.page = (pageId, fn) => {
    const go = () => {
      try {
        FZ.db.init();
        if (!A.current()) { location.replace('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search)); return; }
        const main = mount(pageId);
        document.title = `${(A.NAV.find((n) => n.id === pageId) || { label: 'Member profile' }).label} | ${FZ.settings().gymName}`;
        if (!A.canView(pageId)) { main.innerHTML = ui.empty({ icon: 'lock', title: 'You don’t have access to this page', text: `The ${A.current().role} role cannot open this area. Ask an administrator if you need access.`, actionHTML: '<a class="btn btn-primary" href="dashboard.html">Back to dashboard</a>' }); ui.icons(); return; }
        try { fn(main, { canEdit: A.canEdit(pageId), canDelete: A.canDelete(), me: A.current() }); }
        catch (err) { console.error(err); main.innerHTML = `<div class="card card-pad"><div class="alert bad"><i data-lucide="alert-triangle"></i><div><b>This page hit a problem.</b><br>${esc(err.message)}<br><button class="btn btn-outline btn-sm" style="margin-top:.6rem" onclick="location.reload()">Reload page</button></div></div></div>`; }
        ui.icons();
      } catch (err) { document.body.innerHTML = `<div style="padding:2rem;font-family:sans-serif"><h2>FitZone could not start</h2><p>${esc(err.message)}</p><p>Try Settings → reset, or clear this site’s storage.</p></div>`; console.error(err); }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  };

  /* Shared helpers used by many pages */
  admin.guardWrite = (ctx, fn) => (...a) => { if (!ctx.canEdit) return ui.toast('Your role has view-only access here.', 'warn'); return fn(...a); };
  admin.confirmDelete = async (what, extra) => { if (!FZ.auth.canDelete()) { ui.toast('Only administrators can delete records.', 'warn'); return false; } return ui.confirm({ title: `Delete ${what}?`, message: extra || 'This cannot be undone.', confirmText: 'Delete', danger: true }); };
  admin.memberOptions = (filter) => FZ.db.all('members').filter(filter || (() => true)).sort((a, b) => a.name.localeCompare(b.name)).map((m) => ({ value: m.id, label: `${m.name} (${m.id})` }));
  admin.trainerOptions = () => FZ.db.all('trainers').filter((t) => t.status === 'Active').map((t) => ({ value: t.id, label: t.name }));
  admin.planOptions = (all) => FZ.db.all('plans').filter((p) => all || p.status === 'Active').map((p) => ({ value: p.id, label: `${p.name} (${u.money(p.price)} / ${p.duration} days)` }));
  admin.memberLink = (id, name) => FZ.db.get('members', id) ? `<a href="member-detail.html?id=${esc(id)}" style="font-weight:700" class="hover:underline">${esc(name || id)}</a>` : `<span title="Member record removed" style="color:var(--muted)">${esc(name || id)} <span class="badge">removed</span></span>`;
  admin.statusMember = (m) => ui.status(FZ.biz.memberStatus(m));
})(window.FZ);
