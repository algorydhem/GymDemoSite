/* Membership application: validated, duplicate-safe, creates a Pending member and subscription. */
(function (FZ) {
  const u = FZ.u, ui = FZ.ui, db = FZ.db, B = FZ.biz; const esc = u.esc;
  FZ.pages.registration = () => {
    const form = document.getElementById('reg-form'); const T = u.today();
    const plans = db.all('plans').filter((p) => p.status === 'Active').sort((a, b) => a.duration - b.duration);
    const want = new URLSearchParams(location.search).get('plan');
    const fields = [
      { name: 'name', label: 'Full name', required: true }, { name: 'father', label: 'Father’s name', required: true },
      { name: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female', 'Other'], required: true }, { name: 'dob', label: 'Date of birth', type: 'date', required: true, max: u.addDays(T, -365 * 12), min: '1930-01-01' },
      { name: 'phone', label: 'Phone number', type: 'tel', required: true, placeholder: '0300-1234567' }, { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'address', label: 'Address', required: true, span: 2 }, { name: 'emergencyName', label: 'Emergency contact name', required: true }, { name: 'emergency', label: 'Emergency contact phone', type: 'tel', required: true },
      { name: 'planId', label: 'Membership plan', type: 'select', required: true, options: plans.map((p) => ({ value: p.id, label: `${p.name}: ${u.money(p.price)} / ${p.duration} days` })), default: plans.some((p) => p.id === want) ? want : '' },
      { name: 'start', label: 'Membership start date', type: 'date', required: true, min: T, default: T, validate: (v) => (v < T ? 'Start date cannot be in the past.' : '') },
      { name: 'goal', label: 'Fitness goals', type: 'select', required: true, options: FZ.act ? FZ.act.GOALS : ['Build muscle', 'Lose weight', 'Improve stamina', 'General fitness', 'Strength gains', 'Flexibility and mobility', 'Sports performance'], placeholder: 'What do you want to achieve?' },
      { name: 'medical', label: 'Medical notes (optional)', type: 'textarea', span: 2, help: 'Injuries, conditions or allergies our coaches should know about. This is shared only with staff.' },
      { name: 'agree', label: 'I confirm the details are correct and I am fit to exercise, or have consulted a doctor.', type: 'checkbox', span: 2, validate: (v) => (v ? '' : 'Please confirm before submitting.') },
    ];
    if (!plans.length) { form.innerHTML = ui.empty({ icon: 'badge-percent', title: 'Registration is temporarily closed', text: 'No membership plans are open right now. Please call us.' }); ui.icons(); return; }
    form.querySelector('[data-fields]').innerHTML = ui.formHTML(fields, {}); ui.bindForm(form);
    const sum = document.getElementById('reg-sum'); const upd = () => { const p = plans.find((x) => x.id === form.elements.planId.value); if (!p) { sum.innerHTML = '<span style="color:var(--muted)">Pick a plan to see what you will pay.</span>'; return; } const st = form.elements.start.value || T; sum.innerHTML = `<b>${esc(p.name)}</b><div class="text-sm" style="color:var(--muted)">${p.duration} days: ${u.fmtDate(st)} to ${u.fmtDate(u.addDays(st, p.duration))}</div><div style="margin-top:.5rem">Plan <b>${u.money(p.price)}</b>${p.regFee ? ` + registration <b>${u.money(p.regFee)}</b>` : ''}${p.discount ? ` − discount <b>${u.money(p.discount)}</b>` : ''}</div><div class="display" style="font-size:2rem;color:var(--brand)">${u.money(Math.max(0, p.price + p.regFee - p.discount))}</div><div class="text-xs" style="color:var(--muted)">Payable at the gym when your application is approved.</div>`; };
    form.addEventListener('input', upd); form.addEventListener('change', upd); upd();
    let busy = false;
    form.addEventListener('submit', (e) => {
      e.preventDefault(); if (busy) return;
      const { values, errors } = ui.readForm(form, fields); const age = u.age(values.dob); if (!errors.dob && values.dob && age < 12) errors.dob = 'Members must be at least 12 years old.';
      ui.showErrors(form, errors); if (Object.keys(errors).length) return; if (form.elements.website && form.elements.website.value) return;
      busy = true; const btn = form.querySelector('[type=submit]'); btn.disabled = true;
      try {
        const r = B.applyOnline(values); const m = r.member;
        const due = r.sub.due; const el = document.getElementById('reg-ok');
        el.querySelector('[data-id]').textContent = m.id; el.querySelector('[data-detail]').innerHTML = `${esc(m.name)}, your application for the <b>${esc(r.plan.name)}</b> is saved. Planned start: <b>${u.fmtDate(r.sub.start)}</b>. Amount due at the gym: <b>${u.money(due)}</b>.`;
        el.hidden = false; form.hidden = true; document.getElementById('reg-side').hidden = true; el.focus(); scrollTo({ top: 0, behavior: 'smooth' });
        document.getElementById('reg-print').onclick = () => { const s = FZ.settings(); u.printHTML(`<div class="receipt"><h2 class="display" style="font-size:2rem">${esc(s.gymName)}: Application received</h2><table><tr><td>Member ID</td><td><b>${m.id}</b></td></tr><tr><td>Name</td><td>${esc(m.name)}</td></tr><tr><td>Plan</td><td>${esc(r.plan.name)}</td></tr><tr><td>Start date</td><td>${u.fmtDate(r.sub.start)}</td></tr><tr><td>Amount due</td><td>${u.money(due)}</td></tr></table><p style="margin-top:1rem;font-size:.9rem">Bring this slip and a photo ID to reception to activate your membership.<br>${esc(s.address)} · ${esc(s.phone)}</p></div>`); };
        ui.icons();
      } catch (err) {
        const errs = err.errors || { _: err.message }; if (errs.phone && /already exists/.test(errs.phone)) errs.phone = 'This phone number is already registered. Please call us if you need help with your membership.'; if (errs.email && /already exists/.test(errs.email)) errs.email = 'This email is already registered. Please call us if you need help.'; ui.showErrors(form, errs);
      } finally { busy = false; btn.disabled = false; }
    });
  };
})(window.FZ);
