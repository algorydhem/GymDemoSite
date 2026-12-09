FZ.admin.page('employees', (main, ctx) => {
  const u = FZ.u, ui = FZ.ui, db = FZ.db, A = FZ.admin, act = FZ.act; const esc = u.esc;
  A.canEditPage = () => ctx.canEdit;
  main.innerHTML = ui.pageHead('Employees', 'Front desk, maintenance and operations staff. Trainers are managed separately.', '<button class="btn btn-primary" id="add"><i data-lucide="plus"></i>Add employee</button>') + '<section class="card" id="tbl"></section>';
  function form(e) {
    ui.formModal({ title: e ? `Edit ${e.name}` : 'Add employee', values: Object.assign({ status: 'Active', joinDate: u.today() }, e || {}), submitText: e ? 'Save employee' : 'Add employee',
      fields: [{ name: 'name', label: 'Full name', required: true }, { name: 'designation', label: 'Designation', required: true }, { name: 'phone', label: 'Phone', type: 'tel', required: true }, { name: 'email', label: 'Email', type: 'email' }, { name: 'joinDate', label: 'Joining date', type: 'date', required: true }, { name: 'salary', label: 'Monthly salary (PKR)', type: 'number', min: 0, required: true }, { name: 'status', label: 'Status', type: 'select', options: ['Active', 'On Leave', 'Resigned'], required: true }],
      onSubmit: (v) => { e ? db.update('employees', e.id, v) : db.insert('employees', v); ui.toast(e ? 'Employee updated.' : 'Employee added.', 'success'); tbl.refresh(); } });
  }
  const tbl = ui.table(main.querySelector('#tbl'), {
    caption: 'Employees', exportName: 'fitzone-employees', defaultSort: { key: 'id', dir: 'asc' }, getRows: () => db.all('employees'), filters: [{ id: 'status', label: 'Status', key: 'status', options: ['Active', 'On Leave', 'Resigned'] }],
    columns: [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Name', render: (e) => `<div class="flex items-center gap-2">${ui.avatar(e.name)}<b>${esc(e.name)}</b></div>` }, { key: 'designation', label: 'Designation' }, { key: 'phone', label: 'Phone' }, { key: 'email', label: 'Email', render: (e) => esc(e.email || '—') }, { key: 'joinDate', label: 'Joined', render: (e) => u.fmtDate(e.joinDate), csv: (e) => e.joinDate }, { key: 'salary', label: 'Salary', num: true, render: (e) => u.money(e.salary), csv: (e) => e.salary }, { key: 'status', label: 'Status', render: (e) => ui.status(e.status) }],
    actions: [{ id: 'view', icon: 'eye', label: 'Profile and salary records' }, { id: 'edit', icon: 'pencil', label: 'Edit' }, { id: 'pay', icon: 'banknote', label: 'Pay salary' }, ...(ctx.canDelete ? [{ id: 'delete', icon: 'trash-2', label: 'Delete', tone: 'danger' }] : [])],
    onAction: async (a, e) => { if (a === 'view') act.staffProfile('employees', e.id, tbl.refresh); if (a === 'edit') form(db.get('employees', e.id)); if (a === 'pay') act.paySalary('employees', e.id, tbl.refresh); if (a === 'delete' && await A.confirmDelete(e.name, 'Salary records stay in Expenses.')) { db.removeWhere('attendance', (x) => x.type === 'employee' && x.personId === e.id); db.remove('employees', e.id); ui.toast('Employee deleted.', 'success'); tbl.refresh(); } },
    emptyTitle: 'No employees yet', emptyText: 'Add staff to track salaries and attendance.',
  });
  main.querySelector('#add').addEventListener('click', () => form());
});
