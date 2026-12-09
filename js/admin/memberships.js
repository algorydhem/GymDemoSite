FZ.admin.page('membership-plans', (main, ctx) => {
  const u = FZ.u, ui = FZ.ui, db = FZ.db, B = FZ.biz, A = FZ.admin; const esc = u.esc;
  const TYPES = { Monthly: 30, Quarterly: 90, 'Six-Month': 180, Annual: 365, Custom: 0 };
  main.innerHTML = ui.pageHead('Membership plans', 'Plans shown on the public Memberships page when active.', ctx.canEdit ? '<button class="btn btn-primary" id="add"><i data-lucide="plus"></i>Add plan</button>' : '') + '<section class="card" id="tbl"></section>';
  const enrolled = (p) => db.all('members').filter((m) => m.planId === p.id && B.isActive(m)).length;
  function form(p) {
    const v = p || { type: 'Monthly', duration: 30, status: 'Active', regFee: 0, discount: 0, price: '' };
    const fields = [
      { name: 'name', label: 'Plan name', required: true, span: 2 }, { name: 'type', label: 'Plan type', type: 'select', options: Object.keys(TYPES), required: true }, { name: 'duration', label: 'Duration (days)', type: 'number', min: 1, max: 1825, required: true },
      { name: 'price', label: 'Price (PKR)', type: 'number', min: 0, required: true }, { name: 'regFee', label: 'Registration fee (PKR)', type: 'number', min: 0, help: 'Charged on a member’s first subscription only.' },
      { name: 'discount', label: 'Default discount (PKR)', type: 'number', min: 0 }, { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'], required: true },
      { name: 'description', label: 'Description', span: 2 }, { name: 'features', label: 'Included facilities (one per line)', type: 'textarea', rows: 5, span: 2, required: true },
      { name: 'popular', label: 'Highlight as “Most popular” on the website', type: 'checkbox', span: 2 },
    ];
    ui.formModal({
      title: p ? `Edit ${p.name}` : 'Add plan', size: 'lg', fields, values: Object.assign({}, v, { features: (v.features || []).join('\n') }), submitText: p ? 'Save plan' : 'Add plan',
      extra: '<div class="alert info" id="prev" style="margin-top:1rem"><i data-lucide="calendar"></i><div></div></div>',
      onOpen: (f) => { const pv = f.querySelector('#prev div'); const up = () => { const d = +f.elements.duration.value || 0; pv.innerHTML = d > 0 ? `A member starting today (${u.fmtDate(u.today())}) would be active until <b>${u.fmtDate(u.addDays(u.today(), d))}</b>.` : 'Enter a duration to preview the expiry date.'; }; f.elements.type.addEventListener('change', () => { if (TYPES[f.elements.type.value]) { f.elements.duration.value = TYPES[f.elements.type.value]; } up(); }); f.elements.duration.addEventListener('input', up); up(); },
      onSubmit: (val) => {
        const rec = { name: val.name, type: val.type, duration: val.duration, price: val.price, regFee: val.regFee || 0, discount: val.discount || 0, status: val.status, description: val.description, features: val.features.split('\n').map((x) => x.trim()).filter(Boolean), popular: val.popular };
        if (rec.discount > rec.price + rec.regFee) throw new db.ValidationError({ discount: 'Discount cannot exceed price plus registration fee.' });
        if (rec.popular) db.all('plans').filter((x) => x.popular && x.id !== (p && p.id)).forEach((x) => db.update('plans', x.id, { popular: false }));
        p ? db.update('plans', p.id, rec) : db.insert('plans', rec); ui.toast(p ? 'Plan updated.' : 'Plan added.', 'success'); tbl.refresh();
      },
    });
  }
  const tbl = ui.table(main.querySelector('#tbl'), {
    caption: 'Membership plans', exportName: 'fitzone-plans', pageSize: 10, getRows: () => db.all('plans'), filters: [{ id: 'status', label: 'Status', key: 'status', options: ['Active', 'Inactive'] }],
    columns: [
      { key: 'name', label: 'Plan', render: (p) => `<b>${esc(p.name)}</b>${p.popular ? ' ' + ui.badge('Popular', 'orange') : ''}<div class="text-xs" style="color:var(--muted)">${esc(p.description || '')}</div>` },
      { key: 'type', label: 'Type' }, { key: 'duration', label: 'Duration', render: (p) => `${p.duration} days`, csv: (p) => p.duration }, { key: 'price', label: 'Price', num: true, render: (p) => u.money(p.price), csv: (p) => p.price },
      { key: 'regFee', label: 'Reg. fee', num: true, render: (p) => u.money(p.regFee) }, { key: 'discount', label: 'Discount', num: true, render: (p) => u.money(p.discount) },
      { key: 'id', label: 'Active members', value: enrolled, render: (p) => enrolled(p), csv: enrolled }, { key: 'status', label: 'Status', render: (p) => ui.status(p.status) },
    ],
    actions: (p) => [{ id: 'members', icon: 'users', label: 'View enrolled members' }, ...(ctx.canEdit ? [{ id: 'toggle', icon: p.status === 'Active' ? 'toggle-right' : 'toggle-left', label: p.status === 'Active' ? 'Deactivate' : 'Activate' }, { id: 'edit', icon: 'pencil', label: 'Edit' }] : []), ...(ctx.canDelete ? [{ id: 'delete', icon: 'trash-2', label: 'Delete', tone: 'danger' }] : [])],
    onAction: async (a, p) => {
      if (a === 'edit') form(db.get('plans', p.id));
      if (a === 'toggle') { db.update('plans', p.id, { status: p.status === 'Active' ? 'Inactive' : 'Active' }); ui.toast(`${p.name} is now ${p.status === 'Active' ? 'inactive' : 'active'}.`, 'success'); tbl.refresh(); }
      if (a === 'members') { const ms = db.all('members').filter((m) => m.planId === p.id); const m = ui.modal({ title: `${p.name}: enrolled members`, size: 'lg', body: ms.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Member</th><th>Expiry</th><th>Status</th></tr></thead><tbody>${ms.map((x) => `<tr><td>${A.memberLink(x.id, x.name)}</td><td>${u.fmtDate(x.expiry)}</td><td>${A.statusMember(x)}</td></tr>`).join('')}</tbody></table></div>` : ui.empty({ icon: 'users', title: 'Nobody on this plan', text: 'Members appear here after they are assigned the plan.' }), footer: '<button class="btn btn-outline" data-close>Close</button>' }); }
      if (a === 'delete') {
        const used = db.all('subscriptions').filter((s) => s.planId === p.id).length;
        if (used) return ui.toast(`${p.name} has ${used} subscription record${used > 1 ? 's' : ''}, so it can’t be deleted. Deactivate it instead to keep history intact.`, 'warn', 6000);
        if (await A.confirmDelete(p.name)) { db.remove('plans', p.id); ui.toast('Plan deleted.', 'success'); tbl.refresh(); }
      }
    },
    emptyTitle: 'No plans yet', emptyText: 'Create a plan to start selling memberships.',
  });
  const add = main.querySelector('#add'); if (add) add.addEventListener('click', () => form());
});
