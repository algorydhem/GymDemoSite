/* Shared admin dialogs: member form, enrol/renew/change, extend, status changes, payments, receipts. */
window.FZ = window.FZ || {};
(function (FZ) {
  const u = FZ.u, ui = FZ.ui, db = FZ.db, B = FZ.biz, A = FZ.admin; const esc = u.esc;
  const act = (FZ.act = {});
  const done = (cb, msg) => { if (msg) ui.toast(msg, 'success'); if (cb) cb(); };
  const GOALS = ['Build muscle', 'Lose weight', 'Improve stamina', 'General fitness', 'Strength gains', 'Flexibility and mobility', 'Sports performance', 'Rehabilitation'];
  act.GOALS = GOALS;

  /* ---------- Add / edit member ---------- */
  act.memberForm = (member, onDone, defaults = {}) => {
    const editing = !!member; const T = u.today(); const v = Object.assign({ gender: '', start: T, method: 'Cash' }, defaults, member || {});
    const fields = [
      { name: 'name', label: 'Full name', required: true, maxlength: 80 }, { name: 'father', label: 'Father’s name' },
      { name: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female', 'Other'], required: true }, { name: 'dob', label: 'Date of birth', type: 'date', max: T },
      { name: 'phone', label: 'Phone number', type: 'tel', required: true }, { name: 'email', label: 'Email', type: 'email' },
      { name: 'address', label: 'Address', span: 2 },
      { name: 'emergencyName', label: 'Emergency contact name' }, { name: 'emergency', label: 'Emergency contact phone', type: 'tel', required: true },
      { name: 'goal', label: 'Fitness goal', type: 'select', options: GOALS, placeholder: 'Select a goal' }, { name: 'trainerId', label: 'Assigned trainer', type: 'select', options: A.trainerOptions(), placeholder: 'No trainer' },
      ...(editing ? [] : [
        { name: 'planId', label: 'Membership plan', type: 'select', options: A.planOptions(), placeholder: 'Decide later (save as pending)', help: 'Choosing a plan creates the subscription and activates the member.' },
        { name: 'start', label: 'Membership start date', type: 'date' },
        { name: 'amount', label: 'Amount paid now (optional)', type: 'number', min: 0, help: 'Leave empty to record the payment later.' },
        { name: 'method', label: 'Payment method', type: 'select', options: B.METHODS },
      ]),
      { name: 'medical', label: 'Medical notes', type: 'textarea', span: 2, help: 'Conditions, injuries or allergies the coaches should know about.' },
    ];
    ui.formModal({
      title: editing ? `Edit ${member.name}` : 'Add member', size: 'lg', fields, values: v, submitText: editing ? 'Save changes' : 'Add member',
      onSubmit: (val) => {
        if (editing) { db.update('members', member.id, { name: val.name, father: val.father, gender: val.gender, dob: val.dob, phone: val.phone, email: val.email, address: val.address, emergencyName: val.emergencyName, emergency: val.emergency, goal: val.goal, trainerId: val.trainerId, medical: val.medical }); return done(onDone, 'Member updated.'); }
        const m = db.insert('members', { name: val.name, father: val.father, gender: val.gender, dob: val.dob, phone: val.phone, email: val.email, address: val.address, emergencyName: val.emergencyName, emergency: val.emergency, goal: val.goal, trainerId: val.trainerId, medical: val.medical, planId: '', planName: '', joinDate: val.start || T, start: '', expiry: '', status: 'Pending' });
        if (val.planId) { try { B.enroll({ memberId: m.id, planId: val.planId, type: 'New', start: val.start || T, amount: val.amount, method: val.method }); } catch (e) { db.remove('members', m.id); throw e; } }
        done(onDone, `${m.name} added as ${m.id}.`);
      },
    });
  };

  /* ---------- Enrol / renew / change plan (always an explicit confirmation) ---------- */
  act.enrollDialog = (o) => {
    const type = o.type || 'New'; const T = u.today(); const m = o.memberId ? db.get('members', o.memberId) : null;
    const titles = { New: 'Assign membership', Renewal: 'Renew membership', Change: 'Change membership plan' };
    const defPlan = type === 'Renewal' && m && db.get('plans', m.planId) && db.get('plans', m.planId).status === 'Active' ? m.planId : '';
    const fields = [
      m ? { name: 'memberId', type: 'hidden', default: m.id } : { name: 'memberId', label: 'Member', type: 'select', options: A.memberOptions((x) => x.status !== 'Cancelled' || type === 'New'), required: true, span: 2 },
      { name: 'planId', label: 'Membership plan', type: 'select', options: A.planOptions(), required: true, default: defPlan, span: 2 },
      { name: 'start', label: 'Start date', type: 'date', required: true, default: T, help: type === 'Renewal' ? 'Defaults to the day the current membership ends, so no days are lost.' : '' },
      { name: 'discount', label: 'Discount (PKR)', type: 'number', min: 0 },
      ...(type === 'Change' ? [{ name: 'carryOver', label: 'Carry over remaining days from the current plan', type: 'checkbox', span: 2 }] : []),
      { name: 'amount', label: 'Amount paid now (optional)', type: 'number', min: 0 }, { name: 'method', label: 'Payment method', type: 'select', options: B.METHODS, default: 'Cash' },
      { name: 'note', label: 'Note', span: 2 },
    ];
    const modal = ui.formModal({
      title: (m ? `${titles[type]}: ${m.name}` : titles[type]), fields, size: 'lg', submitText: type === 'Renewal' ? 'Confirm renewal' : type === 'Change' ? 'Confirm plan change' : 'Assign membership',
      extra: '<div class="alert info" id="enr-sum" style="margin-top:1rem"><i data-lucide="calculator"></i><div>Pick a plan to see the price and expiry date.</div></div>' + (type === 'Renewal' ? '<p class="text-xs" style="color:var(--muted);margin-top:.6rem">Memberships never renew automatically. This renewal is created only when you confirm it.</p>' : ''),
      onOpen: (form) => {
        const sum = form.querySelector('#enr-sum div');
        const upd = () => {
          const pid = form.elements.planId.value, mid = form.elements.memberId.value; const p = db.get('plans', pid); if (!p) { sum.textContent = 'Pick a plan to see the price and expiry date.'; return; }
          const mem = db.get('members', mid); if (type === 'Renewal' && mem && mem.expiry && mem.expiry >= T && !form.elements.start.dataset.touched) form.elements.start.value = mem.expiry;
          if (!form.elements.discount.dataset.touched) form.elements.discount.value = p.discount || '';
          const first = mid && !db.find('subscriptions', (s) => s.memberId === mid && s.type !== 'Extension').length; const reg = first ? p.regFee : 0; const disc = u.num(form.elements.discount.value);
          const total = Math.max(0, p.price + reg - disc); const days = p.duration + (type === 'Change' && form.elements.carryOver && form.elements.carryOver.checked && mem && mem.expiry > T ? u.diffDays(mem.expiry, T) : 0);
          const st = type === 'Change' ? T : (form.elements.start.value || T);
          sum.innerHTML = `<b>${esc(p.name)}</b>: ${u.money(p.price)}${reg ? ` + ${u.money(reg)} registration fee` : ''}${disc ? ` − ${u.money(disc)} discount` : ''} = <b>${u.money(total)}</b> due.<br>Runs ${u.fmtDate(st)} to <b>${u.fmtDate(u.addDays(st, days))}</b> (${days} days).`;
          form.elements.amount.max = total;
        };
        form.addEventListener('input', (e) => { if (e.target.name === 'start' || e.target.name === 'discount') e.target.dataset.touched = '1'; upd(); }); form.addEventListener('change', upd); upd();
      },
      onSubmit: (val) => { const sub = B.enroll(Object.assign({}, val, { type })); done(o.onDone, `${titles[type]} complete. Expires ${u.fmtDate(sub.end)}.`); },
    });
    return modal;
  };

  act.extendDialog = (memberId, onDone) => {
    const m = db.get('members', memberId);
    ui.formModal({ title: `Extend membership: ${m.name}`, size: 'sm', submitText: 'Extend membership', fields: [{ name: 'days', label: 'Extra days', type: 'number', min: 1, max: 365, required: true, default: 7 }, { name: 'note', label: 'Reason', placeholder: 'e.g. goodwill, gym closure', span: 2 }], extra: `<p class="text-sm" style="color:var(--muted);margin-top:1rem">Current expiry: <b>${u.fmtDate(m.expiry)}</b>. An extension adds a free entry to the membership history.</p>`, onSubmit: (v) => { const s = B.extend(memberId, v.days, v.note); done(onDone, `Extended to ${u.fmtDate(s.end)}.`); } });
  };

  act.statusDialog = async (memberId, kind, onDone) => {
    const m = db.get('members', memberId);
    if (kind === 'resume') { if (await ui.confirm({ title: `Resume ${m.name}?`, message: 'The membership becomes active again.', confirmText: 'Resume', danger: false, icon: 'play' })) { B.resume(memberId); done(onDone, 'Membership resumed.'); } return; }
    if (kind === 'approve') { if (await ui.confirm({ title: `Approve ${m.name}?`, message: 'This activates the pending application and its subscription.', confirmText: 'Approve', danger: false, icon: 'user-check' })) { B.approve(memberId); done(onDone, `${m.name} is now active.`); } return; }
    const cancel = kind === 'cancel';
    ui.formModal({ title: `${cancel ? 'Cancel' : 'Suspend'} membership: ${m.name}`, size: 'sm', submitText: cancel ? 'Cancel membership' : 'Suspend membership', fields: [{ name: 'note', label: 'Reason (kept in history)', type: 'textarea', required: cancel }], extra: `<div class="alert ${cancel ? 'bad' : 'warn'}" style="margin-top:1rem"><i data-lucide="alert-triangle"></i><div>${cancel ? 'Cancelling ends the membership and removes the member from class rosters. Payment history is kept.' : 'A suspended member cannot check in or join classes until resumed.'}</div></div>`, onSubmit: (v) => { cancel ? B.cancel(memberId, v.note) : B.suspend(memberId, v.note); done(onDone, cancel ? 'Membership cancelled.' : 'Membership suspended.'); } });
  };

  /* ---------- Payments ---------- */
  act.paymentDialog = (o = {}) => {
    const withBalance = db.all('members').filter((m) => B.outstandingSubs(m.id).length);
    if (o.memberId && !B.outstandingSubs(o.memberId).length) return ui.toast('This member has nothing outstanding. Renew their membership to create a new charge.', 'info', 5000);
    if (!withBalance.length) return ui.toast('There are no outstanding balances to collect.', 'info');
    const T = u.today();
    const fields = [
      { name: 'memberId', label: 'Member', type: 'select', required: true, span: 2, default: o.memberId || '', options: withBalance.sort((a, b) => a.name.localeCompare(b.name)).map((m) => ({ value: m.id, label: `${m.name} (${m.id}), owes ${u.money(B.memberBalance(m.id))}` })) },
      { name: 'subscriptionId', label: 'For subscription', type: 'select', required: true, span: 2, options: [] },
      { name: 'amount', label: 'Amount received', type: 'number', min: 1, required: true }, { name: 'method', label: 'Payment method', type: 'select', options: B.METHODS, required: true, default: 'Cash' },
      { name: 'date', label: 'Payment date', type: 'date', required: true, default: T, max: T }, { name: 'notes', label: 'Notes', placeholder: 'e.g. transaction reference' },
    ];
    ui.formModal({
      title: 'Record payment', size: 'lg', fields, submitText: 'Record payment',
      extra: '<div class="alert info" id="pay-sum" style="margin-top:1rem"><i data-lucide="wallet"></i><div></div></div><div style="margin-top:.6rem"><button type="button" class="btn btn-outline btn-sm" id="pay-full">Pay the full balance</button></div>',
      onOpen: (form) => {
        const sum = form.querySelector('#pay-sum div'); let bal = 0;
        const fill = () => { const subs = B.outstandingSubs(form.elements.memberId.value); const pays = db.all('payments'); form.elements.subscriptionId.innerHTML = subs.map((s) => `<option value="${s.id}">${esc(s.planName)} (${s.type}, ${u.fmtDate(s.start)}), balance ${u.money(B.balance(Object.assign({}, s, { status: s.status === 'Pending' ? 'Active' : s.status }), pays))}</option>`).join('') || '<option value="">No outstanding subscriptions</option>'; if (o.subscriptionId && subs.some((s) => s.id === o.subscriptionId)) { form.elements.subscriptionId.value = o.subscriptionId; o.subscriptionId = null; } calc(); };
        const calc = () => { const s = db.get('subscriptions', form.elements.subscriptionId.value); if (!s) { sum.textContent = 'Select a member to see what they owe.'; bal = 0; return; } const paid = B.paidFor(s.id); bal = Math.max(0, s.due - paid); const amt = u.num(form.elements.amount.value); sum.innerHTML = `Total <b>${u.money(s.price + s.regFee)}</b>${s.discount ? ` − discount <b>${u.money(s.discount)}</b>` : ''} = due <b>${u.money(s.due)}</b>. Already paid <b>${u.money(paid)}</b>. Outstanding <b>${u.money(bal)}</b>.${amt > 0 ? `<br>After this payment, remaining: <b>${u.money(Math.max(0, bal - amt))}</b>.` : ''}`; form.elements.amount.max = bal; };
        form.elements.memberId.addEventListener('change', fill); form.elements.subscriptionId.addEventListener('change', calc); form.elements.amount.addEventListener('input', calc);
        form.querySelector('#pay-full').addEventListener('click', () => { form.elements.amount.value = bal; calc(); });
        if (form.elements.memberId.value) fill(); else calc();
      },
      onSubmit: (v) => { const p = B.recordPayment(v); done(o.onDone, `Payment ${p.receiptNo} recorded.`); act.receipt(p.id); },
    });
  };

  act.receiptHTML = (p) => {
    const s = FZ.settings(); const m = db.get('members', p.memberId) || { name: p.memberName, id: p.memberId };
    return `<div class="receipt"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #F97316;padding-bottom:1rem;margin-bottom:1rem"><div style="display:flex;gap:.8rem;align-items:center">${A.logoHTML(s)}<div><div class="display" style="font-size:1.8rem">${esc(s.gymName)}</div><div style="font-size:.78rem;color:#555">${esc(s.address || '')}<br>${esc(s.phone || '')} · ${esc(s.email || '')}</div></div></div><div style="text-align:right"><div class="display" style="font-size:1.6rem;color:#F97316">PAYMENT RECEIPT</div><div style="font-size:.85rem"><b>${esc(p.receiptNo)}</b><br>${u.fmtDate(p.date)}</div></div></div>
      <table style="margin-bottom:1rem"><tr><td style="width:30%;color:#666">Received from</td><td><b>${esc(m.name)}</b> (${esc(p.memberId)})</td></tr>${m.phone ? `<tr><td style="color:#666">Phone</td><td>${esc(m.phone)}</td></tr>` : ''}<tr><td style="color:#666">Membership plan</td><td>${esc(p.planName)}</td></tr><tr><td style="color:#666">Payment method</td><td>${esc(p.method)}</td></tr><tr><td style="color:#666">Payment ID</td><td>${esc(p.id)}</td></tr></table>
      <table><thead><tr><th>Description</th><th style="text-align:right">Amount</th></tr></thead><tbody><tr><td>Total amount (plan + fees)</td><td style="text-align:right">${u.money(p.total)}</td></tr><tr><td>Discount</td><td style="text-align:right">− ${u.money(p.discount)}</td></tr><tr><td><b>Paid in this payment</b></td><td style="text-align:right"><b>${u.money(p.paid)}</b></td></tr><tr><td>Remaining balance after this payment</td><td style="text-align:right;${p.remaining > 0 ? 'color:#B91C1C;font-weight:700' : ''}">${u.money(p.remaining)}</td></tr></tbody></table>
      <p style="margin-top:.8rem;font-size:.85rem">Status: <b>${p.remaining === 0 ? 'Paid in full' : 'Partial payment'}</b>${p.notes ? ` · Note: ${esc(p.notes)}` : ''}</p>
      <div style="display:flex;justify-content:space-between;margin-top:3.5rem;font-size:.8rem;color:#555"><div style="border-top:1px solid #999;padding-top:.4rem;min-width:200px">Member signature</div><div style="border-top:1px solid #999;padding-top:.4rem;min-width:200px;text-align:right">Authorized signature<br><span style="font-size:.72rem">Received by ${esc(p.receivedBy || '')}</span></div></div>
      <p style="text-align:center;font-size:.72rem;color:#888;margin-top:1.8rem">Thank you for training with ${esc(s.gymName)}. This receipt was generated electronically.</p></div>`;
  };
  act.receipt = (id) => {
    const p = db.get('payments', id); if (!p) return ui.toast('Payment not found.', 'error');
    const m = ui.modal({ title: `Receipt ${p.receiptNo}`, size: 'lg', body: `<div style="overflow:auto">${act.receiptHTML(p)}</div>`, footer: '<button class="btn btn-outline" data-close>Close</button><button class="btn btn-primary" id="rc-print"><i data-lucide="printer"></i> Print receipt</button>' });
    m.el.querySelector('#rc-print').addEventListener('click', () => u.printHTML(act.receiptHTML(p))); ui.icons();
  };
})(window.FZ);

/* ---------- Staff profile (trainers and employees) ---------- */
(function (FZ) {
  const u = FZ.u, ui = FZ.ui, db = FZ.db, B = FZ.biz, A = FZ.admin, act = FZ.act; const esc = u.esc;
  act.paySalary = (coll, id, onDone) => {
    const s = db.get(coll, id);
    ui.formModal({ title: `Pay salary: ${s.name}`, size: 'sm', submitText: 'Record salary payment', fields: [{ name: 'amount', label: 'Amount (PKR)', type: 'number', min: 1, required: true, default: s.salary }, { name: 'date', label: 'Date', type: 'date', required: true, default: u.today() }, { name: 'method', label: 'Method', type: 'select', options: B.METHODS, default: 'Bank Transfer' }], extra: '<p class="text-xs" style="color:var(--muted);margin-top:1rem">Saved as a Salaries expense so it appears in Expenses and the Profit/Loss report.</p>', onSubmit: (v) => { B.paySalary(s, v.amount, v.date, v.method); ui.toast('Salary recorded.', 'success'); if (onDone) onDone(); } });
  };
  act.staffProfile = (coll, id, onDone) => {
    const s = db.get(coll, id); if (!s) return; const kind = coll === 'trainers' ? 'trainer' : 'employee';
    const sal = B.salaryHistory(id), T = u.today(); const att = db.find('attendance', (a) => a.type === kind && a.personId === id && a.date >= u.addDays(T, -30));
    const classes = coll === 'trainers' ? db.find('classes', (c) => c.trainerId === id) : [], members = coll === 'trainers' ? db.find('members', (m) => m.trainerId === id) : [];
    const m = ui.modal({ title: s.name, size: 'lg', footer: `<button class="btn btn-outline" data-close>Close</button>${A.canEditPage && A.canEditPage() ? `<button class="btn btn-primary" id="sp-pay"><i data-lucide="banknote"></i> Pay salary</button>` : ''}`, body: `<div class="flex items-center gap-4" style="margin-bottom:1rem">${coll === 'trainers' ? `<img src="${esc(s.image || u.avatar(s.name))}" data-name="${esc(s.name)}" alt="" onerror="FZ.u.imgFallback(this)" style="width:84px;height:84px;border-radius:16px;object-fit:cover">` : ui.avatar(s.name)}<div><div style="font-weight:800;font-size:1.1rem">${esc(s.specialization || s.designation)}</div><div class="text-sm" style="color:var(--muted)">${s.id} · ${ui.status(s.status).replace(/\n/g, '')}</div></div></div>
      <div class="grid gap-4 md:grid-cols-2"><div>${ui.kv([['Phone', esc(s.phone)], ['Email', esc(s.email)], ['Joined', u.fmtDate(s.joinDate)], ...(coll === 'trainers' ? [['Experience', `${s.experience} years`]] : []), ['Monthly salary', u.money(s.salary)], ['Attendance (30 days)', `${att.filter((a) => a.status !== 'Absent').length} days present`]])}</div>
      <div>${coll === 'trainers' ? `<div class="panel-title" style="margin-bottom:.4rem">Assigned classes (${classes.length})</div>${classes.map((c) => `<div class="text-sm" style="padding:.25rem 0">${esc(c.name)} <span style="color:var(--muted)">· ${c.days.join(', ')} ${u.fmtTime(c.startTime)}</span></div>`).join('') || '<div class="text-sm" style="color:var(--muted)">None</div>'}<div class="panel-title" style="margin:.9rem 0 .4rem">Assigned members (${members.length})</div>${members.slice(0, 8).map((x) => `<div class="text-sm">${A.memberLink(x.id, x.name)}</div>`).join('') || '<div class="text-sm" style="color:var(--muted)">None</div>'}${members.length > 8 ? `<div class="text-xs" style="color:var(--muted)">and ${members.length - 8} more</div>` : ''}` : ''}</div></div>
      <div class="panel-title" style="margin:1.2rem 0 .4rem">Salary records</div>${sal.length ? `<div class="table-wrap" style="max-height:220px"><table class="tbl"><thead><tr><th>Date</th><th>Method</th><th class="num">Amount</th></tr></thead><tbody>${sal.slice(0, 12).map((e) => `<tr><td>${u.fmtDate(e.date)}</td><td>${esc(e.method)}</td><td class="num">${u.money(e.amount)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="text-sm" style="color:var(--muted)">No salary payments recorded yet.</div>'}` });
    const b = m.el.querySelector('#sp-pay'); if (b) b.addEventListener('click', () => { m.close(); act.paySalary(coll, id, onDone); }); ui.icons();
  };
})(window.FZ);

/* ---------- Gym information form (used by Settings and Website management) ---------- */
(function (FZ) {
  const u = FZ.u, ui = FZ.ui, db = FZ.db, act = FZ.act; const esc = u.esc;
  act.gymInfoForm = (el, o = {}) => {
    const s = FZ.settings(), soc = db.obj('content').social || {};
    const fields = [
      ...(o.brand ? [{ name: 'logo', label: 'Logo', type: 'image', span: 2, help: 'Square images look best. Large images are resized automatically.' }, { name: 'gymName', label: 'Gym name', required: true }, { name: 'tagline', label: 'Tagline' }, { name: 'foundedYear', label: 'Year founded', type: 'number', min: 1900, max: new Date().getFullYear() }] : []),
      { name: 'address', label: 'Address', span: 2, required: true }, { name: 'phone', label: 'Phone', type: 'tel', required: true }, { name: 'email', label: 'Email', type: 'email', required: true }, { name: 'website', label: 'Website' },
      { name: 'hours', label: 'Opening hours (one per line: Days | Hours)', type: 'textarea', rows: 4, span: 2, help: 'Example: Monday to Saturday | 6:00 AM to 11:00 PM' },
      ...(o.social ? ['facebook', 'instagram', 'twitter', 'youtube', 'whatsapp'].map((k) => ({ name: 's_' + k, label: k[0].toUpperCase() + k.slice(1) + ' link', type: 'url' })) : []),
    ];
    const values = Object.assign({}, s, { hours: (s.openingHours || []).map((h) => `${h.days} | ${h.time}`).join('\n') }, Object.fromEntries(Object.keys(soc).map((k) => [`s_${k}`, soc[k]])));
    el.innerHTML = `<form novalidate>${ui.formHTML(fields, values)}<div class="field-error" data-err="_form"></div><div style="margin-top:1.2rem"><button class="btn btn-primary" type="submit">Save changes</button></div></form>`;
    const form = el.querySelector('form'); ui.bindForm(form);
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const { values: v, errors } = ui.readForm(form, fields); ui.showErrors(form, errors); if (Object.keys(errors).length) return;
      const patch = { address: v.address, phone: v.phone, email: v.email, website: v.website, openingHours: (v.hours || '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((p) => p[0]).map((p) => ({ days: p[0], time: p[1] || '' })) };
      if (o.brand) Object.assign(patch, { logo: v.logo, gymName: v.gymName, tagline: v.tagline, foundedYear: v.foundedYear || s.foundedYear });
      try { db.patchObj('settings', patch); if (o.social) db.patchObj('content', { social: Object.fromEntries(['facebook', 'instagram', 'twitter', 'youtube', 'whatsapp'].map((k) => [k, v['s_' + k] || ''])) }); ui.toast('Saved. The public website now shows these details.', 'success'); if (o.brand) setTimeout(() => location.reload(), 700); } catch (err) { ui.showErrors(form, { _: err.message }); }
    });
  };
})(window.FZ);
