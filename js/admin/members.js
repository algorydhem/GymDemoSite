(function () {
  const FZ = window.FZ, u = FZ.u, ui = FZ.ui, db = FZ.db, B = FZ.biz, A = FZ.admin, act = FZ.act; const esc = u.esc;
  const expiryBadge = (m) => { if (!m.expiry) return '<span style="color:var(--muted)">—</span>'; const st = B.memberStatus(m), d = B.daysLeft(m); if (st === 'Expired') return ui.badge(`Expired ${-d}d ago`, 'red'); if (st !== 'Active') return ''; return d <= 3 ? ui.badge(`${d}d left`, 'red') : d <= 7 ? ui.badge(`${d}d left`, 'yellow') : ''; };

  /* ================= Members list ================= */
  if (document.body.dataset.page === 'members') FZ.admin.page('members', (main, ctx) => {
    const q = new URLSearchParams(location.search);
    main.innerHTML = ui.pageHead('Members', 'Everyone who trains at your gym.', ctx.canEdit ? '<button class="btn btn-primary" id="add"><i data-lucide="user-plus"></i>Add member</button>' : '') + '<section class="card" id="tbl"></section>';
    const rows = () => { const subs = db.all('subscriptions'), pays = db.all('payments'); return db.all('members').map((m) => Object.assign(m, { _status: B.memberStatus(m), _pay: B.payStatus(m, subs.filter((s) => s.memberId === m.id), pays) })); };
    const tbl = ui.table(main.querySelector('#tbl'), {
      caption: 'Members', searchPlaceholder: 'Search name, ID, phone or email', exportName: 'fitzone-members', defaultSort: { key: 'id', dir: 'desc' }, getRows: rows,
      initialFilters: { status: q.get('status') || '' },
      filters: [{ id: 'status', label: 'Status', key: '_status', options: B.MEMBER_STATUSES }, { id: 'plan', label: 'Plans', key: 'planId', options: db.all('plans').map((p) => ({ value: p.id, label: p.name })) }, { id: 'pay', label: 'Payments', key: '_pay', options: ['Paid', 'Partial', 'Pending'] }],
      columns: [
        { key: 'id', label: 'Member ID', render: (m) => `<a href="member-detail.html?id=${m.id}" style="font-weight:700;color:var(--brand)">${m.id}</a>` },
        { key: 'name', label: 'Name', render: (m) => `<div class="flex items-center gap-2">${ui.avatar(m.name)}<div><a href="member-detail.html?id=${m.id}" style="font-weight:700">${esc(m.name)}</a><div class="text-xs" style="color:var(--muted)">${esc(m.gender || '')}${m.dob ? ` · ${u.age(m.dob)} yrs` : ''}</div></div></div>` },
        { key: 'phone', label: 'Contact' }, { key: 'email', label: 'Email', render: (m) => esc(m.email || '—') },
        { key: 'planName', label: 'Plan', render: (m) => esc(m.planName || '—') },
        { key: 'joinDate', label: 'Joined', render: (m) => u.fmtDate(m.joinDate), csv: (m) => m.joinDate },
        { key: 'expiry', label: 'Expiry', render: (m) => `${u.fmtDate(m.expiry)} ${expiryBadge(m)}`, csv: (m) => m.expiry },
        { key: '_pay', label: 'Payment', render: (m) => ui.status(m._pay) }, { key: '_status', label: 'Status', render: (m) => ui.status(m._status) },
      ],
      actions: (m) => [{ id: 'view', icon: 'eye', label: 'View profile' }, ...(ctx.canEdit ? [{ id: 'edit', icon: 'pencil', label: 'Edit' }] : []), ...(ctx.canEdit && m.status === 'Pending' ? [{ id: 'approve', icon: 'user-check', label: 'Approve application' }] : []), ...(ctx.canDelete ? [{ id: 'delete', icon: 'trash-2', label: 'Delete', tone: 'danger' }] : [])],
      onAction: async (a, m) => {
        if (a === 'view') location.href = `member-detail.html?id=${m.id}`;
        if (a === 'edit') act.memberForm(db.get('members', m.id), tbl.refresh);
        if (a === 'approve') act.statusDialog(m.id, 'approve', tbl.refresh);
        if (a === 'delete' && await A.confirmDelete(`${m.name}`, 'Their payments and subscription history are kept for your financial records. Attendance, workout plans, diet plans and class registrations are removed. This cannot be undone.')) { B.removeMember(m.id); ui.toast('Member deleted. Financial history was kept.', 'success'); tbl.refresh(); }
      },
      emptyTitle: 'No members yet', emptyText: 'Add your first member to get started.', emptyAction: ctx.canEdit ? '<button class="btn btn-primary btn-sm" id="add2">Add member</button>' : '',
    });
    main.addEventListener('click', (e) => { if (e.target.closest('#add2')) act.memberForm(null, tbl.refresh); });
    const add = main.querySelector('#add'); if (add) add.addEventListener('click', () => act.memberForm(null, tbl.refresh));
    if (q.get('new') === '1' && ctx.canEdit) act.memberForm(null, tbl.refresh);
    document.addEventListener('fz:change', () => tbl.refresh());
  });

  /* ================= Member profile ================= */
  if (document.body.dataset.page === 'member-detail') FZ.admin.page('member-detail', (main, ctx) => {
    const id = new URLSearchParams(location.search).get('id');
    let tab = 'overview';
    const notFound = () => { main.innerHTML = ui.empty({ icon: 'user-x', title: 'Member not found', text: `No member with ID “${id || ''}” exists. They may have been deleted.`, actionHTML: '<a class="btn btn-primary" href="members.html">Back to members</a>' }); ui.icons(); };
    function draw() {
      const m = db.get('members', id); if (!m) return notFound();
      const st = B.memberStatus(m), subs = B.subsOf(id), pays = B.paymentsOf(id), bal = B.memberBalance(id), plan = db.get('plans', m.planId), tr = db.get('trainers', m.trainerId);
      const d = B.daysLeft(m); const can = ctx.canEdit;
      const btn = (aid, icon, label, cls = 'btn-outline') => `<button class="btn ${cls} btn-sm" data-do="${aid}"><i data-lucide="${icon}"></i>${label}</button>`;
      const actions = !can ? '' : [
        st === 'Pending' ? btn('approve', 'user-check', 'Approve', 'btn-primary') : '',
        ['Active', 'Expired'].includes(st) ? btn('renew', 'refresh-cw', 'Renew', st === 'Expired' ? 'btn-primary' : 'btn-outline') + btn('change', 'repeat', 'Change plan') + btn('extend', 'calendar-plus', 'Extend') : '',
        st === 'Cancelled' ? btn('renew', 'rotate-ccw', 'Reactivate with new plan', 'btn-primary') : '',
        bal > 0 ? btn('pay', 'wallet', `Collect ${u.money(bal)}`, 'btn-primary') : '',
        ['Active', 'Expired'].includes(st) ? btn('suspend', 'pause-circle', 'Suspend') : '', st === 'Suspended' ? btn('resume', 'play-circle', 'Resume', 'btn-primary') : '',
        !['Cancelled'].includes(st) ? btn('cancel', 'x-circle', 'Cancel') : '', btn('edit', 'pencil', 'Edit'), ctx.canDelete ? btn('delete', 'trash-2', 'Delete', 'btn-outline" style="color:var(--bad)') : '',
      ].join('');
      main.innerHTML = `<div style="margin-bottom:.75rem"><a href="members.html" class="text-sm" style="color:var(--muted)"><i data-lucide="arrow-left" style="width:14px;height:14px;display:inline"></i> All members</a></div>
      <section class="card card-pad"><div class="flex flex-wrap items-center gap-4"><span class="avatar" style="width:4.2rem;height:4.2rem;font-size:1.4rem">${esc(u.initials(m.name))}</span>
        <div style="flex:1;min-width:220px"><div class="flex flex-wrap items-center gap-2"><h1 class="display" style="font-size:2.4rem">${esc(m.name)}</h1>${ui.status(st)}${ui.status(B.payStatus(m, subs, pays)) }</div><div class="text-sm" style="color:var(--muted)">${m.id} · ${esc(m.phone)}${m.email ? ' · ' + esc(m.email) : ''}</div></div>
        <div class="flex flex-wrap gap-2">${actions}</div></div>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" style="margin-top:1.25rem">
          ${[['Plan', esc(m.planName || 'No plan')], ['Expires', m.expiry ? u.fmtDate(m.expiry) : '—'], ['Time left', !m.expiry ? '—' : st === 'Expired' ? `<span style="color:var(--bad)">Expired ${-d} days ago</span>` : st !== 'Active' ? st : `${d} days`], ['Outstanding balance', bal ? `<span style="color:var(--bad)">${u.money(bal)}</span>` : u.money(0)]].map(([k, v]) => `<div style="background:var(--surface-2);border-radius:12px;padding:.8rem 1rem"><div class="text-xs" style="color:var(--muted);font-weight:700">${k}</div><div style="font-weight:800;font-size:1.05rem">${v}</div></div>`).join('')}</div></section>
      <div id="tabs" style="margin-top:1.25rem"></div><div id="tab-body"></div>`;
      ui.tabs(main.querySelector('#tabs'), [{ id: 'overview', label: 'Overview' }, { id: 'history', label: `Membership history (${subs.length})` }, { id: 'payments', label: `Payments (${pays.length})` }, { id: 'attendance', label: 'Attendance' }, { id: 'plans', label: 'Workout & diet plans' }, { id: 'medical', label: 'Medical notes' }], (t) => { tab = t; body(); }, tab);
      const body = () => {
        const el = main.querySelector('#tab-body'); const T = u.today();
        if (tab === 'overview') el.innerHTML = `<div class="grid gap-4 lg:grid-cols-2"><section class="card card-pad"><h3 class="panel-title" style="margin-bottom:.8rem">Personal information</h3>${ui.kv([['Full name', esc(m.name)], ['Father’s name', esc(m.father)], ['Gender', esc(m.gender)], ['Date of birth', m.dob ? `${u.fmtDate(m.dob)} (${u.age(m.dob)} years)` : ''], ['Phone', esc(m.phone)], ['Email', esc(m.email)], ['Address', esc(m.address)], ['Emergency contact', m.emergency ? `${esc(m.emergencyName || '')} ${esc(m.emergency)}` : ''], ['Fitness goal', esc(m.goal)], ['Assigned trainer', tr ? esc(tr.name) : '']])}</section>
          <section class="card card-pad"><h3 class="panel-title" style="margin-bottom:.8rem">Membership information</h3>${ui.kv([['Member ID', m.id], ['Joined', u.fmtDate(m.joinDate)], ['Current plan', esc(m.planName)], ['Plan price', plan ? u.money(plan.price) : ''], ['Current term', m.start ? `${u.fmtDate(m.start)} to ${u.fmtDate(m.expiry)}` : ''], ['Status', ui.status(st)], ['Total paid', u.money(u.sum(pays, (p) => p.paid))], ['Outstanding', u.money(bal)], ['Renewals', String(subs.filter((s) => s.type === 'Renewal').length)]])}</section></div>`;
        if (tab === 'history') el.innerHTML = `<section class="card">${subs.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Type</th><th>Plan</th><th>Start</th><th>End</th><th class="num">Due</th><th class="num">Balance</th><th>Status</th><th>Note</th></tr></thead><tbody>${subs.map((s) => `<tr><td>${s.id}</td><td>${ui.status(s.type)}</td><td>${esc(s.planName)}</td><td>${u.fmtDate(s.start)}</td><td>${u.fmtDate(s.end)}</td><td class="num">${u.money(s.due)}</td><td class="num">${u.money(B.balance(s))}</td><td>${ui.status(B.subStatus(s))}</td><td class="wrap text-xs">${esc(s.note)}</td></tr>`).join('')}</tbody></table></div>` : ui.empty({ icon: 'history', title: 'No membership history', text: 'Assign a plan to start the history.' })}</section>`;
        if (tab === 'payments') el.innerHTML = `<section class="card">${pays.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Receipt</th><th>Date</th><th>Plan</th><th class="num">Total</th><th class="num">Discount</th><th class="num">Paid</th><th class="num">Remaining</th><th>Method</th><th>Status</th><th></th></tr></thead><tbody>${pays.map((p) => `<tr><td>${esc(p.receiptNo)}</td><td>${u.fmtDate(p.date)}</td><td>${esc(p.planName)}</td><td class="num">${u.money(p.total)}</td><td class="num">${u.money(p.discount)}</td><td class="num"><b>${u.money(p.paid)}</b></td><td class="num">${u.money(p.remaining)}</td><td>${esc(p.method)}</td><td>${ui.status(p.status)}</td><td><button class="btn btn-ghost btn-icon" data-receipt="${p.id}" aria-label="View receipt"><i data-lucide="receipt-text"></i></button></td></tr>`).join('')}</tbody></table></div>` : ui.empty({ icon: 'wallet', title: 'No payments yet', text: 'Payments recorded for this member appear here.' })}</section>`;
        if (tab === 'attendance') { const att = db.find('attendance', (a) => a.type === 'member' && a.personId === id).sort((a, b) => b.date.localeCompare(a.date)); const last30 = att.filter((a) => a.date >= u.addDays(T, -30) && a.status !== 'Absent'); el.innerHTML = `<div class="grid gap-3 sm:grid-cols-3" style="margin-bottom:1rem">${ui.statCard({ label: 'Visits in last 30 days', value: last30.length, icon: 'footprints' })}${ui.statCard({ label: 'Last visit', value: att[0] ? u.fmtDate(att[0].date) : '—', icon: 'calendar-check', tone: 'blue' })}${ui.statCard({ label: 'Total check-ins', value: att.filter((a) => a.status !== 'Absent').length, icon: 'clipboard-check', tone: 'green' })}</div><section class="card">${att.length ? `<div class="table-wrap" style="max-height:420px"><table class="tbl"><thead><tr><th>Date</th><th>Check-in</th><th>Check-out</th><th>Status</th></tr></thead><tbody>${att.slice(0, 60).map((a) => `<tr><td>${u.fmtDate(a.date)}</td><td>${u.fmtTime(a.checkIn)}</td><td>${a.checkOut ? u.fmtTime(a.checkOut) : '—'}</td><td>${ui.status(a.status)}</td></tr>`).join('')}</tbody></table></div>` : ui.empty({ icon: 'clipboard-x', title: 'No attendance yet', text: 'Check-ins will be listed here.' })}</section>`; }
        if (tab === 'plans') { const w = db.find('workouts', (x) => x.memberId === id), dp = db.find('diets', (x) => x.memberId === id); el.innerHTML = `<div class="grid gap-4 lg:grid-cols-2"><section class="card card-pad"><div class="flex justify-between"><h3 class="panel-title">Workout plans</h3><a class="btn btn-ghost btn-sm" href="workout-plans.html">Manage</a></div>${w.length ? w.map((x) => `<div style="padding:.7rem 0;border-top:1px solid var(--line)"><b>${esc(x.name)}</b><div class="text-xs" style="color:var(--muted)">${esc(x.goal)} · ${(x.exercises || []).length} exercises · ${u.fmtDate(x.startDate)} to ${u.fmtDate(x.endDate)}</div></div>`).join('') : ui.empty({ icon: 'activity', title: 'No workout plan', text: 'Assign one from Workout Plans.' })}</section><section class="card card-pad"><div class="flex justify-between"><h3 class="panel-title">Diet plans</h3><a class="btn btn-ghost btn-sm" href="diet-plans.html">Manage</a></div>${dp.length ? dp.map((x) => `<div style="padding:.7rem 0;border-top:1px solid var(--line)"><b>${esc(x.name)}</b><div class="text-xs" style="color:var(--muted)">${esc(x.goal)} · ${x.calorieTarget} kcal/day</div></div>`).join('') : ui.empty({ icon: 'salad', title: 'No diet plan', text: 'Assign one from Diet Plans.' })}</section></div>`; }
        if (tab === 'medical') el.innerHTML = `<section class="card card-pad"><h3 class="panel-title" style="margin-bottom:.6rem">Medical notes</h3>${m.medical ? `<p style="white-space:pre-wrap">${esc(m.medical)}</p>` : '<p style="color:var(--muted)">No medical notes were recorded.</p>'}<div class="alert warn" style="margin-top:1rem"><i data-lucide="shield-alert"></i><div class="text-sm">Medical information is sensitive. This demo stores it unencrypted in the browser. Do not enter real medical data.</div></div></section>`;
        ui.icons();
      };
      body();
    }
    main.addEventListener('click', async (e) => {
      const r = e.target.closest('[data-receipt]'); if (r) return act.receipt(r.dataset.receipt);
      const b = e.target.closest('[data-do]'); if (!b) return; const k = b.dataset.do, m = db.get('members', id);
      if (k === 'renew') act.enrollDialog({ memberId: id, type: 'Renewal', onDone: draw }); if (k === 'change') act.enrollDialog({ memberId: id, type: 'Change', onDone: draw });
      if (k === 'extend') act.extendDialog(id, draw); if (k === 'pay') act.paymentDialog({ memberId: id, onDone: draw });
      if (['suspend', 'cancel', 'resume', 'approve'].includes(k)) act.statusDialog(id, k, draw); if (k === 'edit') act.memberForm(m, draw);
      if (k === 'delete' && await A.confirmDelete(m.name, 'Payments and subscription history are kept for your financial records; attendance, plans and class registrations are removed.')) { B.removeMember(id); ui.toast('Member deleted.', 'success'); location.href = 'members.html'; }
    });
    draw();
  });
})();
