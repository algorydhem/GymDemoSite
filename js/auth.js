/* DEMO AUTHENTICATION. Stored in the browser, readable and editable by anyone. NOT secure. */
window.FZ = window.FZ || {};
(function (FZ) {
  const u = FZ.u; const A = (FZ.auth = {});
  const SKEY = 'fitzone_session';
  // access: 'rw' read/write, 'r' read only
  A.ACCESS = {
    dashboard: { Admin: 'rw', Trainer: 'r', Receptionist: 'rw' }, members: { Admin: 'rw', Trainer: 'r', Receptionist: 'rw' }, 'member-detail': { Admin: 'rw', Trainer: 'r', Receptionist: 'rw' },
    'membership-plans': { Admin: 'rw', Receptionist: 'r' }, subscriptions: { Admin: 'rw', Receptionist: 'rw' }, payments: { Admin: 'rw', Receptionist: 'rw' },
    trainers: { Admin: 'rw' }, employees: { Admin: 'rw' }, classes: { Admin: 'rw', Trainer: 'r', Receptionist: 'rw' }, attendance: { Admin: 'rw', Trainer: 'rw', Receptionist: 'rw' },
    'workout-plans': { Admin: 'rw', Trainer: 'rw' }, 'diet-plans': { Admin: 'rw', Trainer: 'rw' }, equipment: { Admin: 'rw', Trainer: 'r' }, expenses: { Admin: 'rw' },
    reports: { Admin: 'rw' }, 'website-content': { Admin: 'rw' }, inquiries: { Admin: 'rw', Receptionist: 'rw' }, settings: { Admin: 'rw' },
  };
  A.NAV = [
    { g: 'Overview', id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard' },
    { g: 'People', id: 'members', label: 'Members', icon: 'users' }, { id: 'membership-plans', label: 'Membership Plans', icon: 'badge-percent' }, { id: 'subscriptions', label: 'Subscriptions', icon: 'calendar-check' }, { id: 'payments', label: 'Payments', icon: 'wallet' }, { id: 'trainers', label: 'Trainers', icon: 'dumbbell' }, { id: 'employees', label: 'Employees', icon: 'contact-round' },
    { g: 'Gym floor', id: 'classes', label: 'Classes & Schedules', icon: 'calendar-days' }, { id: 'attendance', label: 'Attendance', icon: 'clipboard-check' }, { id: 'workout-plans', label: 'Workout Plans', icon: 'activity' }, { id: 'diet-plans', label: 'Diet Plans', icon: 'salad' }, { id: 'equipment', label: 'Equipment', icon: 'wrench' },
    { g: 'Business', id: 'expenses', label: 'Expenses', icon: 'receipt' }, { id: 'reports', label: 'Reports', icon: 'chart-no-axes-combined' },
    { g: 'Website', id: 'website-content', label: 'Website Management', icon: 'panels-top-left' }, { id: 'inquiries', label: 'Inquiries', icon: 'messages-square' },
    { g: 'System', id: 'settings', label: 'Settings', icon: 'settings' },
  ];
  const read = () => { try { return JSON.parse(sessionStorage.getItem(SKEY) || localStorage.getItem(SKEY) || 'null'); } catch (e) { return null; } };
  A.current = () => { const s = read(); if (!s) return null; const usr = FZ.db.ready ? FZ.db.get('users', s.userId) : null; if (FZ.db.ready && (!usr || usr.status !== 'Active')) { A.clear(); return null; } return s; };
  A.clear = () => { try { sessionStorage.removeItem(SKEY); localStorage.removeItem(SKEY); } catch (e) { /* ignore */ } };
  A.logout = () => { A.clear(); location.href = 'login.html'; };
  A.level = (page) => { const s = A.current(); return s ? ((A.ACCESS[page] || {})[s.role] || null) : null; };
  A.canView = (page) => !!A.level(page);
  A.canEdit = (page) => A.level(page) === 'rw';
  A.canDelete = () => { const s = A.current(); return !!s && s.role === 'Admin'; };
  A.isRole = (r) => { const s = A.current(); return !!s && s.role === r; };

  let fails = 0, lockUntil = 0;
  A.login = (email, password, remember) => {
    if (Date.now() < lockUntil) throw new Error(`Too many attempts. Try again in ${Math.ceil((lockUntil - Date.now()) / 1000)} seconds.`);
    const usr = FZ.db.all('users').find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase());
    if (!usr || usr.password !== password || usr.status !== 'Active') { if (++fails >= 5) { lockUntil = Date.now() + 30000; fails = 0; } throw new Error('Email or password is incorrect.'); }
    fails = 0; A.clear();
    const sess = { userId: usr.id, name: usr.name, email: usr.email, role: usr.role, at: Date.now() };
    (remember ? localStorage : sessionStorage).setItem(SKEY, JSON.stringify(sess)); return sess;
  };
  A.initLogin = () => {
    FZ.db.init();
    if (A.current()) { location.replace(new URLSearchParams(location.search).get('next') || 'dashboard.html'); return; }
    const form = document.getElementById('login-form'), err = document.getElementById('login-error');
    const show = (m) => { err.textContent = m; err.hidden = !m; };
    document.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => { form.elements.email.value = b.dataset.demo; form.elements.password.value = b.dataset.pw; show(''); form.elements.password.focus(); }));
    document.getElementById('pw-toggle').addEventListener('click', (e) => { const p = form.elements.password; p.type = p.type === 'password' ? 'text' : 'password'; e.currentTarget.setAttribute('aria-label', p.type === 'password' ? 'Show password' : 'Hide password'); });
    form.addEventListener('submit', (e) => {
      e.preventDefault(); show('');
      if (!u.emailOk(form.elements.email.value)) return show('Enter a valid email address.');
      if (!form.elements.password.value) return show('Enter your password.');
      try { A.login(form.elements.email.value, form.elements.password.value, form.elements.remember.checked); const next = new URLSearchParams(location.search).get('next'); location.href = next && /^[a-z0-9\-]+\.html/.test(next) ? next : 'dashboard.html'; }
      catch (ex) { show(ex.message); form.elements.password.select(); }
    });
    if (window.lucide) window.lucide.createIcons();
  };
})(window.FZ);
