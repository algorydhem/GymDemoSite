FZ.admin.page('dashboard', (main, ctx) => {
  const u = FZ.u, ui = FZ.ui, db = FZ.db, B = FZ.biz, A = FZ.admin, auth = FZ.auth; const esc = u.esc;
  const money = (v) => u.money(v);
  const mini = (title, href, cols, rows, empty) => `<section class="card"><div class="panel-head"><h2 class="panel-title">${title}</h2>${href && auth.canView(href.replace('.html', '')) ? `<a class="btn btn-ghost btn-sm" href="${href}">View all</a>` : ''}</div>${rows.length ? `<div class="table-wrap"><table class="tbl"><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ui.empty(empty)}</section>`;
  const left = (m) => { const d = B.daysLeft(m); return ui.badge(d < 0 ? `Expired ${-d}d ago` : d === 0 ? 'Today' : `${d} day${d === 1 ? '' : 's'}`, d < 0 ? 'red' : d <= 3 ? 'red' : d <= 7 ? 'yellow' : 'green'); };

  function draw() {
    const s = FZ.settings(), prefs = Object.assign({ alerts: true, charts: true, tables: true }, s.dashboard), st = B.stats(), T = u.today();
    const hr = new Date().getHours(); const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    const money_ok = auth.canView('payments'), b = B.expiryBuckets(), fin = B.finance(u.monthStart(), T);
    const quick = [['members.html?new=1', 'user-plus', 'Add member', 'members'], ['payments.html?new=1', 'wallet', 'Record payment', 'payments'], ['attendance.html?new=1', 'clipboard-check', 'Mark attendance', 'attendance']].filter((q) => auth.canEdit(q[3])).map((q, i) => `<a class="btn ${i === 0 ? 'btn-primary' : 'btn-outline'}" href="${q[0]}"><i data-lucide="${q[1]}"></i>${q[2]}</a>`).join('');
    const todayClasses = db.all('classes').filter((c) => c.status === 'Active' && c.days.includes(u.todayDow())).length;
    const cards = [
      { label: 'Total members', value: st.total, icon: 'users', href: 'members.html' }, { label: 'Active members', value: st.active, icon: 'user-check', tone: 'green', href: 'members.html?status=Active' },
      { label: 'Expired memberships', value: st.expired, icon: 'user-x', tone: 'red', href: 'members.html?status=Expired', sub: `${st.pending} pending approval` }, { label: 'New registrations', value: st.newRegs, icon: 'user-plus', tone: 'blue', sub: 'Joined this month' },
      ...(money_ok ? [{ label: 'Revenue this month', value: money(st.monthRevenue), icon: 'banknote', tone: 'green', sub: `Cash collected · billed ${money(fin.recorded)}` }, { label: 'Pending payments', value: money(st.outstanding), icon: 'hourglass', tone: 'yellow', href: 'payments.html?view=outstanding', sub: 'Unpaid balances' }] : [{ label: 'Classes today', value: todayClasses, icon: 'calendar-days', tone: 'green', href: 'classes.html' }, { label: 'Workout plans', value: db.count('workouts'), icon: 'activity', tone: 'yellow', href: 'workout-plans.html' }]),
      { label: 'Active trainers', value: st.trainers, icon: 'dumbbell', tone: 'blue' }, { label: 'Today’s attendance', value: st.todayAttendance, icon: 'clipboard-check', href: 'attendance.html', sub: 'Members checked in' },
    ];
    const members = db.all('members'), pays = db.all('payments');
    const recentReg = members.slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 6);
    const recentPay = pays.slice().sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt)).slice(0, 6);
    const upcoming = members.filter((m) => B.isActive(m) && B.daysLeft(m) <= 14).sort((a, b) => a.expiry.localeCompare(b.expiry)).slice(0, 7);
    const attToday = db.all('attendance').filter((a) => a.type === 'member' && a.date === T).sort((a, b) => b.checkIn.localeCompare(a.checkIn)).slice(0, 7);
    const inqs = db.all('inquiries').filter((q) => q.status === 'New').slice(-6).reverse();

    main.innerHTML = `${ui.pageHead(`${greet}, ${ctx.me.name.split(' ')[0]}`, `Here is how ${s.gymName} is doing today.`, quick)}
    ${prefs.alerts && (b.in3.length || b.in7.length || b.expired.length) ? `<div class="grid gap-3 md:grid-cols-3" style="margin-bottom:1rem">
      <a class="alert bad" href="subscriptions.html?view=expiring3"><i data-lucide="alarm-clock"></i><div><b>${b.in3.length} expiring within 3 days</b><br><span class="text-xs">Reach out before they lapse.</span></div></a>
      <a class="alert warn" href="subscriptions.html?view=expiring"><i data-lucide="calendar-clock"></i><div><b>${b.in7.length} expiring within 7 days</b><br><span class="text-xs">Includes the ${b.in3.length} above.</span></div></a>
      <a class="alert info" href="subscriptions.html?view=expired"><i data-lucide="user-x"></i><div><b>${b.expired.length} already expired</b><br><span class="text-xs">Not counted as active members.</span></div></a></div>` : ''}
    <div class="grid-stats">${cards.map(ui.statCard).join('')}</div>
    ${prefs.charts ? `<div class="grid gap-4 lg:grid-cols-2" style="margin-top:1.25rem">
      <section class="card card-pad"><div class="panel-title" style="margin-bottom:.8rem">${money_ok ? 'Monthly revenue' : 'Membership growth'}</div>${ui.chartBox(money_ok ? 'ch-rev' : 'ch-growth')}</section>
      <section class="card card-pad"><div class="panel-title" style="margin-bottom:.8rem">${money_ok ? 'Membership growth' : 'Plan distribution'}</div>${ui.chartBox(money_ok ? 'ch-growth' : 'ch-plan')}</section>
      <section class="card card-pad"><div class="panel-title" style="margin-bottom:.8rem">Member attendance, last 14 days</div>${ui.chartBox('ch-att')}</section>
      <section class="card card-pad"><div class="panel-title" style="margin-bottom:.8rem">${money_ok ? 'Active members by plan' : 'Attendance by day'}</div>${ui.chartBox(money_ok ? 'ch-plan' : 'ch-att2')}</section></div>` : ''}
    ${prefs.tables ? `<div class="grid gap-4 xl:grid-cols-2" style="margin-top:1.25rem">
      ${mini('Recent registrations', 'members.html', ['Member', 'Plan', 'Joined', 'Status'], recentReg.map((m) => [A.memberLink(m.id, m.name), esc(m.planName || '—'), u.fmtDate(m.joinDate), A.statusMember(m)]), { icon: 'users', title: 'No members yet', text: 'New registrations appear here.' })}
      ${money_ok ? mini('Recent payments', 'payments.html', ['Receipt', 'Member', 'Paid', 'Date'], recentPay.map((p) => [esc(p.receiptNo), A.memberLink(p.memberId, p.memberName), `<b>${money(p.paid)}</b>`, u.fmtDate(p.date)]), { icon: 'wallet', title: 'No payments yet', text: 'Recorded payments show up here.' }) : ''}
      ${mini('Upcoming membership expirations', 'subscriptions.html', ['Member', 'Plan', 'Expires', 'Time left'], upcoming.map((m) => [A.memberLink(m.id, m.name), esc(m.planName), u.fmtDate(m.expiry), left(m)]), { icon: 'calendar-check', title: 'No expirations soon', text: 'Nobody expires in the next 14 days.' })}
      ${mini('Today’s attendance', 'attendance.html', ['Member', 'In', 'Out', 'Status'], attToday.map((a) => [A.memberLink(a.personId, a.personName), u.fmtTime(a.checkIn), a.checkOut ? u.fmtTime(a.checkOut) : '<span style="color:var(--muted)">In gym</span>', ui.status(a.status)]), { icon: 'clipboard-check', title: 'No check-ins yet today', text: 'Mark attendance to see it here.' })}
      ${auth.canView('inquiries') ? mini('Pending inquiries', 'inquiries.html', ['Name', 'Subject', 'Received'], inqs.map((q) => [`<b>${esc(q.name)}</b>`, esc(q.subject), u.fmtDate(q.date)]), { icon: 'messages-square', title: 'Inbox zero', text: 'No new inquiries to answer.' }) : ''}
    </div>` : ''}`;

    if (!prefs.charts) { ui.icons(); return; }
    const mo = B.monthly(6); const fmt = (c) => `${c.dataset.label}: ${money(c.parsed.y)}`;
    ui.chart('ch-rev', { type: 'bar', data: { labels: mo.labels, datasets: [{ label: 'Cash collected', data: mo.collected, backgroundColor: '#F97316', borderRadius: 6 }, { label: 'Recorded revenue', data: mo.recorded, type: 'line', borderColor: '#111827', borderDash: [5, 4], pointRadius: 3, tension: .3, backgroundColor: '#111827' }] }, options: { plugins: { tooltip: { callbacks: { label: fmt } }, legend: { position: 'bottom' } }, scales: { y: { ticks: { callback: (v) => u.compact(v) }, beginAtZero: true } } } });
    ui.chart('ch-growth', { type: 'line', data: { labels: mo.labels, datasets: [{ label: 'Total members', data: mo.totalMembers, borderColor: '#F97316', backgroundColor: 'rgba(249,115,22,.12)', fill: true, tension: .3, pointRadius: 3 }, { label: 'New members', data: mo.newMembers, type: 'bar', backgroundColor: '#111827', borderRadius: 5, barPercentage: .5 }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
    const at = B.attendanceSeries(14);
    ui.chart('ch-att', { type: 'bar', data: { labels: at.labels, datasets: [{ label: 'Check-ins', data: at.values, backgroundColor: '#0EA5E9', borderRadius: 5 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
    const pd = B.planDistribution();
    ui.chart('ch-plan', { type: 'doughnut', data: { labels: pd.labels, datasets: [{ data: pd.values, backgroundColor: ui.PALETTE, borderWidth: 0 }] }, options: { cutout: '62%', plugins: { legend: { position: 'bottom' } } } });
    ui.chart('ch-att2', { type: 'line', data: { labels: at.labels, datasets: [{ label: 'Check-ins', data: at.values, borderColor: '#F97316', tension: .3, fill: false }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
    ui.icons();
  }
  draw();
  let t; const again = () => { clearTimeout(t); t = setTimeout(draw, 80); };
  document.addEventListener('fz:change', again); document.addEventListener('fz:theme', again);
});
