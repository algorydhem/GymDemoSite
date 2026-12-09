/* FitZone business rules. All money/membership logic lives here so every page agrees. */
window.FZ = window.FZ || {};
(function (FZ) {
  const u = FZ.u, db = FZ.db; const B = (FZ.biz = {});
  const fail = (msg, field) => { throw new db.ValidationError({ [field || '_']: msg }); };
  const who = () => (FZ.auth && FZ.auth.current() ? FZ.auth.current().name : 'System');
  B.MEMBER_STATUSES = ['Active', 'Expired', 'Suspended', 'Pending', 'Cancelled'];
  B.METHODS = ['Cash', 'Bank Transfer', 'Card', 'Other'];
  B.CATEGORIES = ['Rent', 'Electricity', 'Water', 'Equipment', 'Salaries', 'Maintenance', 'Marketing', 'Other Expenses'];

  /* ---------- Status ---------- */
  B.subStatus = (s) => (['Cancelled', 'Suspended', 'Pending'].includes(s.status) ? s.status : s.end < u.today() ? 'Expired' : 'Active');
  B.memberStatus = (m) => (['Suspended', 'Pending', 'Cancelled'].includes(m.status) ? m.status : (m.expiry && m.expiry < u.today() ? 'Expired' : 'Active'));
  B.isActive = (m) => B.memberStatus(m) === 'Active';
  B.daysLeft = (m) => (m.expiry ? u.diffDays(m.expiry, u.today()) : 0);
  B.subsOf = (id) => db.find('subscriptions', (s) => s.memberId === id).sort((a, b) => (b.start + b.createdAt).localeCompare(a.start + a.createdAt));
  B.paymentsOf = (id) => db.find('payments', (p) => p.memberId === id).sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));
  B.paidFor = (subId, pays) => u.sum((pays || db.all('payments')).filter((p) => p.subscriptionId === subId), (p) => p.paid);
  B.balance = (s, pays) => (['Cancelled', 'Pending'].includes(s.status) ? 0 : Math.max(0, s.due - B.paidFor(s.id, pays)));
  B.memberBalance = (id) => { const pays = db.all('payments'); return u.sum(B.subsOf(id), (s) => B.balance(s, pays)); };
  B.payStatus = (m, subs, pays) => {
    subs = (subs || B.subsOf(m.id)).filter((s) => s.status !== 'Cancelled'); pays = pays || db.all('payments');
    const due = u.sum(subs, (s) => s.due), paid = u.sum(subs, (s) => Math.min(s.due, B.paidFor(s.id, pays)));
    if (!subs.length || due === 0) return 'Paid';
    return paid >= due ? 'Paid' : paid > 0 ? 'Partial' : 'Pending';
  };
  B.planOf = (m) => db.get('plans', m.planId);

  B.syncMember = (id) => {
    const m = db.get('members', id); if (!m) return null;
    const subs = B.subsOf(id).filter((s) => s.status !== 'Cancelled'); if (!subs.length) return m;
    const latestEnd = subs.reduce((a, s) => (s.end > a ? s.end : a), '');
    const base = subs.filter((s) => s.type !== 'Extension').sort((a, b) => b.start.localeCompare(a.start))[0] || subs[0];
    return db.update('members', id, { planId: base.planId, planName: base.planName, start: base.start, expiry: latestEnd });
  };

  /* ---------- Subscriptions ---------- */
  function newSub(m, p, o) {
    const first = !db.find('subscriptions', (s) => s.memberId === m.id && s.type !== 'Extension').length;
    const regFee = o.regFee != null ? u.num(o.regFee) : (first ? p.regFee : 0);
    const discount = Math.max(0, o.discount != null && o.discount !== '' ? u.num(o.discount) : u.num(p.discount));
    const due = Math.max(0, p.price + regFee - discount);
    const days = o.days != null ? o.days : p.duration;
    return db.insert('subscriptions', { memberId: m.id, memberName: m.name, planId: p.id, planName: p.name, start: o.start, end: u.addDays(o.start, days), duration: days, price: p.price, regFee, discount, due, type: o.type, status: o.status || 'Active', note: o.note || '' });
  }
  B.enroll = (o) => {
    const m = db.get('members', o.memberId); if (!m) fail('Select a member.', 'memberId');
    const p = db.get('plans', o.planId); if (!p) fail('Select a membership plan.', 'planId');
    if (p.status !== 'Active' && !o.allowInactive) fail('This plan is inactive. Activate it first or choose another plan.', 'planId');
    const type = o.type || 'New'; const today = u.today();
    let start = o.start; const cur = B.subsOf(m.id).filter((s) => ['Active', 'Pending', 'Suspended'].includes(s.status))[0];
    if (!start) start = type === 'Renewal' && m.expiry && m.expiry >= today ? m.expiry : today;
    let days = p.duration;
    if (type === 'Change') {
      start = today;
      if (cur && cur.end > today) { if (o.carryOver) days += u.diffDays(cur.end, today); db.update('subscriptions', cur.id, { end: today, note: (cur.note ? cur.note + ' | ' : '') + 'Ended early: plan changed' }); }
    }
    const sub = newSub(m, p, { start, type, discount: o.discount, regFee: o.regFee, note: o.note, days });
    db.update('members', m.id, { status: 'Active' });
    B.syncMember(m.id);
    if (u.num(o.amount) > 0) B.recordPayment({ subscriptionId: sub.id, amount: o.amount, method: o.method, date: o.date || today, notes: 'Collected at enrolment' });
    return sub;
  };
  B.renew = (memberId, planId, o = {}) => B.enroll(Object.assign({ memberId, planId, type: 'Renewal' }, o));
  B.extend = (memberId, days, note) => {
    days = Math.round(u.num(days)); if (days < 1 || days > 365) fail('Enter between 1 and 365 days.', 'days');
    const m = db.get('members', memberId); if (!m) fail('Member not found.');
    if (['Cancelled', 'Suspended'].includes(m.status)) fail(`A ${m.status.toLowerCase()} membership cannot be extended. Reactivate it first.`);
    const p = db.get('plans', m.planId) || { id: m.planId, name: m.planName, price: 0, regFee: 0, discount: 0, duration: days };
    const start = m.expiry && m.expiry >= u.today() ? m.expiry : u.today();
    const sub = db.insert('subscriptions', { memberId: m.id, memberName: m.name, planId: p.id, planName: p.name, start, end: u.addDays(start, days), duration: days, price: 0, regFee: 0, discount: 0, due: 0, type: 'Extension', status: m.status === 'Pending' ? 'Pending' : 'Active', note: note || `Extended by ${days} days` });
    B.syncMember(m.id); return sub;
  };
  B.suspend = (id, note) => { const m = db.get('members', id); if (!m) fail('Member not found.'); db.update('members', id, { status: 'Suspended' }); B.subsOf(id).filter((s) => s.status === 'Active' && s.end >= u.today()).forEach((s) => db.update('subscriptions', s.id, { status: 'Suspended', note: note || s.note })); };
  B.resume = (id) => { db.update('members', id, { status: 'Active' }); B.subsOf(id).filter((s) => s.status === 'Suspended').forEach((s) => db.update('subscriptions', s.id, { status: 'Active' })); };
  B.cancel = (id, note) => { db.update('members', id, { status: 'Cancelled' }); B.subsOf(id).filter((s) => ['Active', 'Pending', 'Suspended'].includes(s.status) && s.end >= u.today()).forEach((s) => db.update('subscriptions', s.id, { status: 'Cancelled', note: note || s.note })); B.leaveAllClasses(id); };
  B.approve = (id) => { db.update('members', id, { status: 'Active' }); B.subsOf(id).filter((s) => s.status === 'Pending').forEach((s) => db.update('subscriptions', s.id, { status: 'Active' })); B.syncMember(id); };
  B.leaveAllClasses = (id) => db.all('classes').forEach((c) => { if ((c.enrolled || []).includes(id)) db.update('classes', c.id, { enrolled: c.enrolled.filter((x) => x !== id) }); });

  /* Deleting a member keeps subscriptions and payments (financial history), which carry a name snapshot. */
  B.removeMember = (id) => {
    db.removeWhere('attendance', (a) => a.type === 'member' && a.personId === id);
    db.removeWhere('workouts', (w) => w.memberId === id); db.removeWhere('diets', (d) => d.memberId === id);
    B.leaveAllClasses(id);
    db.all('inquiries').filter((q) => q.memberId === id).forEach((q) => db.update('inquiries', q.id, { memberId: '' }));
    return db.remove('members', id);
  };


  /* ---------- Public membership application: member (Pending) + pending subscription + inquiry ---------- */
  B.applyOnline = (d) => {
    const p = db.get('plans', d.planId); if (!p || p.status !== 'Active') fail('Please choose one of the available plans.', 'planId');
    const T = u.today(); const start = d.start || T; if (start < T) fail('Start date cannot be in the past.', 'start');
    const m = db.insert('members', { name: d.name, father: d.father, gender: d.gender, dob: d.dob, phone: d.phone, email: d.email, address: d.address, emergencyName: d.emergencyName, emergency: d.emergency, goal: d.goal, medical: d.medical, trainerId: '', planId: p.id, planName: p.name, joinDate: start, start, expiry: u.addDays(start, p.duration), status: 'Pending' });
    try {
      const sub = newSub(m, p, { start, type: 'New', status: 'Pending', note: 'Online application' });
      db.insert('inquiries', { name: m.name, phone: m.phone, email: m.email, subject: `Membership application: ${p.name}`, message: `${m.name} applied online for the ${p.name} starting ${start}. Goal: ${d.goal || 'not given'}.`, date: T, status: 'New', notes: '', memberId: m.id, source: 'Membership application' });
      return { member: m, sub, plan: p };
    } catch (e) { db.remove('members', m.id); throw e; }
  };

  /* ---------- Payments ---------- */
  B.recordPayment = (o) => {
    const sub = db.get('subscriptions', o.subscriptionId); if (!sub) fail('Select the subscription this payment is for.', 'subscriptionId');
    if (sub.status === 'Cancelled') fail('This subscription was cancelled, so no further payment is due.', 'subscriptionId');
    const amount = u.num(o.amount); if (!(amount > 0)) fail('Enter an amount greater than zero.', 'amount');
    const bal = B.balance(Object.assign({}, sub, { status: sub.status === 'Pending' ? 'Active' : sub.status }));
    if (amount > bal) fail(`Amount is more than the outstanding balance (${u.money(bal)}).`, 'amount');
    if (!B.METHODS.includes(o.method)) fail('Choose a payment method.', 'method');
    const remaining = bal - amount;
    return db.insert('payments', { receiptNo: db.nextId('receipts'), memberId: sub.memberId, memberName: sub.memberName, subscriptionId: sub.id, planId: sub.planId, planName: sub.planName, total: sub.price + sub.regFee, discount: sub.discount, paid: amount, remaining, method: o.method, date: o.date || u.today(), status: remaining === 0 ? 'Paid' : 'Partial', notes: o.notes || '', receivedBy: who() });
  };
  /* Voiding removes the payment and re-derives the remaining-balance snapshot of the later payments on that subscription. */
  B.voidPayment = (id) => {
    const p = db.get('payments', id); if (!p) fail('Payment not found.');
    db.remove('payments', id); const sub = db.get('subscriptions', p.subscriptionId); if (!sub) return;
    let run = sub.due;
    db.find('payments', (x) => x.subscriptionId === sub.id).sort((a, b) => (a.date + a.createdAt).localeCompare(b.date + b.createdAt)).forEach((x) => { run = Math.max(0, run - x.paid); db.update('payments', x.id, { remaining: run, status: run === 0 ? 'Paid' : 'Partial' }); });
  };
  B.outstandingSubs = (memberId) => { const pays = db.all('payments'); return B.subsOf(memberId).filter((s) => !['Cancelled'].includes(s.status) && Math.max(0, s.due - B.paidFor(s.id, pays)) > 0); };

  /* ---------- Finance ---------- */
  B.finance = (from, to) => {
    const subs = db.all('subscriptions'), pays = db.all('payments'), exps = db.all('expenses');
    const sIn = subs.filter((s) => !['Cancelled', 'Pending'].includes(s.status) && u.inRange(s.start, from, to));
    const recorded = u.sum(sIn, (s) => s.due);
    const collected = u.sum(pays.filter((p) => u.inRange(p.date, from, to)), (p) => p.paid);
    const outstanding = u.sum(sIn, (s) => B.balance(s, pays));
    const expenses = u.sum(exps.filter((e) => u.inRange(e.date, from, to)), (e) => e.amount);
    return { recorded, collected, outstanding, expenses, profitCash: collected - expenses, profitRecorded: recorded - expenses };
  };
  B.totalOutstanding = () => { const pays = db.all('payments'); return u.sum(db.all('subscriptions'), (s) => B.balance(s, pays)); };
  B.monthly = (n = 6) => {
    const keys = u.lastMonths(n); const pays = db.all('payments'), subs = db.all('subscriptions'), exps = db.all('expenses'), members = db.all('members');
    const by = (arr, f, v) => keys.map((k) => u.sum(arr.filter((x) => u.monthKey(f(x)) === k), v));
    return {
      keys, labels: keys.map(u.monthLabel),
      collected: by(pays, (p) => p.date, (p) => p.paid),
      recorded: by(subs.filter((s) => !['Cancelled', 'Pending'].includes(s.status)), (s) => s.start, (s) => s.due),
      expenses: by(exps, (e) => e.date, (e) => e.amount),
      newMembers: by(members, (m) => m.joinDate, () => 1),
      totalMembers: keys.map((k) => members.filter((m) => u.monthKey(m.joinDate) <= k && m.status !== 'Cancelled').length),
    };
  };
  B.attendanceSeries = (days = 14) => {
    const att = db.all('attendance').filter((a) => a.type === 'member' && a.status !== 'Absent'); const out = { labels: [], values: [] };
    for (let i = days - 1; i >= 0; i--) { const d = u.addDays(u.today(), -i); out.labels.push(u.parse(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })); out.values.push(att.filter((a) => a.date === d).length); }
    return out;
  };
  B.planDistribution = () => { const m = db.all('members').filter(B.isActive); const g = u.groupBy(m, (x) => x.planName || 'No plan'); return { labels: Object.keys(g), values: Object.values(g).map((a) => a.length) }; };

  B.stats = () => {
    const members = db.all('members'), T = u.today(); const mk = T.slice(0, 7);
    const st = members.map(B.memberStatus); const fin = B.finance(u.monthStart(), T);
    return { total: members.length, active: st.filter((s) => s === 'Active').length, expired: st.filter((s) => s === 'Expired').length, pending: st.filter((s) => s === 'Pending').length, newRegs: members.filter((m) => u.monthKey(m.joinDate) === mk).length, monthRevenue: fin.collected, outstanding: B.totalOutstanding(), trainers: db.all('trainers').filter((t) => t.status === 'Active').length, todayAttendance: db.all('attendance').filter((a) => a.type === 'member' && a.date === T && a.status !== 'Absent').length };
  };
  B.expiryBuckets = () => {
    const ms = db.all('members'); const act = ms.filter(B.isActive);
    return { expired: ms.filter((m) => B.memberStatus(m) === 'Expired').sort((a, b) => b.expiry.localeCompare(a.expiry)), in3: act.filter((m) => B.daysLeft(m) <= 3), in7: act.filter((m) => B.daysLeft(m) <= 7).sort((a, b) => a.expiry.localeCompare(b.expiry)) };
  };

  /* ---------- Attendance ---------- */
  B.checkIn = (o) => {
    const type = o.type || 'member'; if (!o.personId) fail('Select a person.', 'personId');
    const date = o.date || u.today();
    if (db.find('attendance', (a) => a.type === type && a.personId === o.personId && a.date === date).length) fail('Attendance is already recorded for this person on this date.', 'personId');
    let person;
    if (type === 'member') { person = db.get('members', o.personId); if (!person) fail('Member not found.', 'personId'); if (o.status !== 'Absent' && !B.isActive(person)) fail(`${person.name} is ${B.memberStatus(person).toLowerCase()}. Only active members can check in.`, 'personId'); }
    else person = db.get(type === 'trainer' ? 'trainers' : 'employees', o.personId);
    if (!person) fail('Person not found.', 'personId');
    const status = o.status || 'Present';
    if (o.checkOut && o.checkIn && o.checkOut < o.checkIn) fail('Check-out cannot be earlier than check-in.', 'checkOut');
    return db.insert('attendance', { type, personId: person.id, personName: person.name, date, checkIn: status === 'Absent' ? '' : (o.checkIn || u.nowTime()), checkOut: o.checkOut || '', status });
  };

  /* ---------- Classes ---------- */
  B.spots = (c) => Math.max(0, c.capacity - (c.enrolled || []).length);
  B.enrollClass = (classId, memberId) => {
    const c = db.get('classes', classId), m = db.get('members', memberId);
    if (!c) fail('Class not found.'); if (!m) fail('Select a member.', 'memberId');
    if (c.status !== 'Active') fail('This class is not active.', 'memberId');
    if (!B.isActive(m)) fail(`${m.name} does not have an active membership.`, 'memberId');
    if ((c.enrolled || []).includes(memberId)) fail(`${m.name} is already registered.`, 'memberId');
    if (B.spots(c) <= 0) fail('This class is full. Increase capacity or remove a member first.', 'memberId');
    return db.update('classes', classId, { enrolled: [...(c.enrolled || []), memberId] });
  };
  B.unenrollClass = (classId, memberId) => { const c = db.get('classes', classId); return db.update('classes', classId, { enrolled: (c.enrolled || []).filter((x) => x !== memberId) }); };
  B.trainerName = (id) => (db.get('trainers', id) || {}).name || 'Unassigned';
  B.classTime = (c) => `${u.fmtTime(c.startTime)} to ${u.fmtTime(c.endTime)}`;
  B.classMins = (c) => { const [a, b] = c.startTime.split(':').map(Number), [x, y] = c.endTime.split(':').map(Number); return (x * 60 + y) - (a * 60 + b); };

  /* ---------- Equipment ---------- */
  B.maintenanceState = (e) => { if (!e.maintenanceDate || ['Retired', 'Damaged'].includes(e.status)) return null; const d = u.diffDays(e.maintenanceDate, u.today()); return d < 0 ? { tone: 'red', text: `Overdue by ${-d} day${d === -1 ? '' : 's'}`, days: d } : d <= 14 ? { tone: 'yellow', text: d === 0 ? 'Due today' : `Due in ${d} day${d === 1 ? '' : 's'}`, days: d } : null; };

  /* ---------- Staff ---------- */
  B.salaryHistory = (staffId) => db.find('expenses', (e) => e.staffId === staffId).sort((a, b) => b.date.localeCompare(a.date));
  B.paySalary = (staff, amount, date, method) => db.insert('expenses', { category: 'Salaries', description: `Salary: ${staff.name}`, amount: u.num(amount), date: date || u.today(), method: method || 'Bank Transfer', notes: '', staffId: staff.id });

  /* ---------- Notifications (bell) ---------- */
  B.notifications = () => {
    const out = [], b = B.expiryBuckets(), inq = db.all('inquiries').filter((q) => q.status === 'New').length, pend = db.all('members').filter((m) => m.status === 'Pending').length;
    if (b.in3.length) out.push({ tone: 'red', icon: 'alarm-clock', title: `${b.in3.length} membership${b.in3.length > 1 ? 's' : ''} expiring within 3 days`, href: 'subscriptions.html?view=expiring' });
    if (b.in7.length - b.in3.length > 0) out.push({ tone: 'yellow', icon: 'calendar-clock', title: `${b.in7.length - b.in3.length} more expiring within 7 days`, href: 'subscriptions.html?view=expiring' });
    if (b.expired.length) out.push({ tone: 'red', icon: 'user-x', title: `${b.expired.length} expired membership${b.expired.length > 1 ? 's' : ''}`, href: 'subscriptions.html?view=expired' });
    if (pend) out.push({ tone: 'blue', icon: 'user-plus', title: `${pend} application${pend > 1 ? 's' : ''} awaiting approval`, href: 'members.html?status=Pending' });
    if (inq) out.push({ tone: 'blue', icon: 'message-square', title: `${inq} new inquir${inq > 1 ? 'ies' : 'y'}`, href: 'inquiries.html' });
    const out2 = db.all('payments').length ? B.totalOutstanding() : 0; if (out2 > 0) out.push({ tone: 'yellow', icon: 'wallet', title: `${u.money(out2)} in unpaid balances`, href: 'payments.html?view=outstanding' });
    const eq = db.all('equipment').filter((e) => B.maintenanceState(e)); if (eq.length) out.push({ tone: 'yellow', icon: 'wrench', title: `${eq.length} equipment item${eq.length > 1 ? 's' : ''} need maintenance`, href: 'equipment.html' });
    return out;
  };
})(window.FZ);
