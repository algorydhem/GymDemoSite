FZ.admin.page('subscriptions', (main, ctx) => {
  const u = FZ.u, ui = FZ.ui, db = FZ.db, B = FZ.biz, A = FZ.admin, act = FZ.act; const esc = u.esc;
  const view = new URLSearchParams(location.search).get('view') || '';
  main.innerHTML = ui.pageHead('Subscriptions & renewals', 'Track every membership term. Nothing renews until you confirm it.', ctx.canEdit ? '<button class="btn btn-primary" id="assign"><i data-lucide="plus"></i>Assign membership</button>' : '') + '<div class="grid-stats" id="cards" style="margin-bottom:1rem"></div><div id="tabs"></div><section class="card" id="tbl"></section>';
  const cards = () => { const b = B.expiryBuckets(); main.querySelector('#cards').innerHTML = [{ label: 'Expiring within 3 days', value: b.in3.length, icon: 'alarm-clock', tone: 'red' }, { label: 'Expiring within 7 days', value: b.in7.length, icon: 'calendar-clock', tone: 'yellow' }, { label: 'Already expired', value: b.expired.length, icon: 'user-x', tone: 'red' }, { label: 'Active memberships', value: db.all('members').filter(B.isActive).length, icon: 'user-check', tone: 'green' }].map(ui.statCard).join(''); ui.icons(); };
  let mode = 'current', tbl;
  const dl = (m) => { const d = B.daysLeft(m), st = B.memberStatus(m); return st === 'Expired' ? ui.badge(`Expired ${-d}d ago`, 'red') : st !== 'Active' ? ui.badge('—') : ui.badge(`${d} day${d === 1 ? '' : 's'}`, d <= 3 ? 'red' : d <= 7 ? 'yellow' : 'green'); };
  function build() {
    const el = main.querySelector('#tbl'); el.innerHTML = '';
    if (mode === 'current') tbl = ui.table(el, {
      caption: 'Current memberships', exportName: 'fitzone-current-memberships', defaultSort: { key: 'expiry', dir: 'asc' }, initialFilters: { window: view === 'expiring3' ? '3' : view === 'expiring' ? '7' : view === 'expired' ? 'expired' : '' },
      getRows: () => db.all('members').filter((m) => m.expiry).map((m) => Object.assign(m, { _s: B.memberStatus(m), _d: B.daysLeft(m) })), searchPlaceholder: 'Search member or plan',
      filters: [{ id: 'window', label: 'Expiry window', allLabel: 'Any expiry', options: [{ value: '3', label: 'Within 3 days' }, { value: '7', label: 'Within 7 days' }, { value: 'expired', label: 'Expired' }], fn: (m, v) => v === 'expired' ? m._s === 'Expired' : m._s === 'Active' && m._d <= +v }, { id: 'status', label: 'Status', key: '_s', options: B.MEMBER_STATUSES }],
      columns: [{ key: 'name', label: 'Member', render: (m) => A.memberLink(m.id, m.name) + `<div class="text-xs" style="color:var(--muted)">${m.id}</div>` }, { key: 'planName', label: 'Plan' }, { key: 'start', label: 'Term start', render: (m) => u.fmtDate(m.start), csv: (m) => m.start }, { key: 'expiry', label: 'Expiry', render: (m) => u.fmtDate(m.expiry), csv: (m) => m.expiry }, { key: '_d', label: 'Remaining', render: dl, csv: (m) => m._d }, { key: '_s', label: 'Status', render: (m) => ui.status(m._s) }, { key: 'phone', label: 'Phone' }],
      actions: (m) => !ctx.canEdit ? [{ id: 'view', icon: 'eye', label: 'View profile' }] : [{ id: 'renew', icon: 'refresh-cw', label: 'Renew' }, { id: 'change', icon: 'repeat', label: 'Change plan' }, { id: 'extend', icon: 'calendar-plus', label: 'Extend' }, m._s === 'Suspended' ? { id: 'resume', icon: 'play-circle', label: 'Resume' } : { id: 'suspend', icon: 'pause-circle', label: 'Suspend' }, { id: 'cancel', icon: 'x-circle', label: 'Cancel', tone: 'danger' }, { id: 'view', icon: 'eye', label: 'View profile' }],
      onAction: (a, m) => { const r = () => { tbl.refresh(); cards(); }; if (a === 'view') location.href = `member-detail.html?id=${m.id}`; if (a === 'renew') act.enrollDialog({ memberId: m.id, type: 'Renewal', onDone: r }); if (a === 'change') act.enrollDialog({ memberId: m.id, type: 'Change', onDone: r }); if (a === 'extend') act.extendDialog(m.id, r); if (['suspend', 'cancel', 'resume'].includes(a)) act.statusDialog(m.id, a, r); },
      emptyTitle: 'No memberships', emptyText: 'Assign a membership to a member to see it here.',
    });
    else tbl = ui.table(el, {
      caption: 'Subscription history', exportName: 'fitzone-subscription-history', defaultSort: { key: 'start', dir: 'desc' }, pageSize: 12,
      getRows: () => { const pays = db.all('payments'); return db.all('subscriptions').map((s) => Object.assign(s, { _s: B.subStatus(s), _b: B.balance(s, pays) })); },
      filters: [{ id: 'type', label: 'Types', key: 'type', options: ['New', 'Renewal', 'Change', 'Extension'] }, { id: 'st', label: 'Status', key: '_s', options: ['Active', 'Expired', 'Suspended', 'Pending', 'Cancelled'] }],
      columns: [{ key: 'id', label: 'ID' }, { key: 'memberName', label: 'Member', render: (s) => A.memberLink(s.memberId, s.memberName) }, { key: 'planName', label: 'Plan' }, { key: 'type', label: 'Type', render: (s) => ui.status(s.type) }, { key: 'start', label: 'Start', render: (s) => u.fmtDate(s.start), csv: (s) => s.start }, { key: 'end', label: 'End', render: (s) => u.fmtDate(s.end), csv: (s) => s.end }, { key: 'due', label: 'Due', num: true, render: (s) => u.money(s.due), csv: (s) => s.due }, { key: '_b', label: 'Balance', num: true, render: (s) => s._b ? `<b style="color:var(--bad)">${u.money(s._b)}</b>` : u.money(0), csv: (s) => s._b }, { key: '_s', label: 'Status', render: (s) => ui.status(s._s) }],
      emptyTitle: 'No history yet', emptyText: 'Every assignment, renewal, plan change and extension is logged here.',
    });
  }
  ui.tabs(main.querySelector('#tabs'), [{ id: 'current', label: 'Current memberships' }, { id: 'history', label: 'History log' }], (t) => { mode = t; build(); });
  cards(); build();
  const a = main.querySelector('#assign'); if (a) a.addEventListener('click', () => act.enrollDialog({ type: 'New', onDone: () => { tbl.refresh(); cards(); } }));
});
