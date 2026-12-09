FZ.admin.page('payments', (main, ctx) => {
  const u = FZ.u, ui = FZ.ui, db = FZ.db, B = FZ.biz, A = FZ.admin, act = FZ.act; const esc = u.esc;
  const q = new URLSearchParams(location.search); let mode = q.get('view') === 'outstanding' ? 'out' : 'pay', tbl;
  main.innerHTML = ui.pageHead('Payments', 'Cash collected is tracked separately from revenue billed.', ctx.canEdit ? '<button class="btn btn-primary" id="add"><i data-lucide="plus"></i>Record payment</button>' : '') + '<div class="grid-stats" id="cards" style="margin-bottom:1rem"></div><div id="tabs"></div><section class="card" id="tbl"></section>';
  const cards = () => { const f = B.finance(u.monthStart(), u.today()); main.querySelector('#cards').innerHTML = [{ label: 'Collected this month', value: u.money(f.collected), icon: 'banknote', tone: 'green', sub: 'Actual cash received' }, { label: 'Billed this month', value: u.money(f.recorded), icon: 'file-text', tone: 'blue', sub: 'Recorded revenue (plans started)' }, { label: 'Total outstanding', value: u.money(B.totalOutstanding()), icon: 'hourglass', tone: 'yellow', sub: 'Across all members' }, { label: 'Receipts issued', value: db.count('payments'), icon: 'receipt' }].map(ui.statCard).join(''); ui.icons(); };
  const range = `<input type="date" class="field" style="width:auto" id="from" aria-label="From date"><input type="date" class="field" style="width:auto" id="to" aria-label="To date">`;
  function build() {
    const el = main.querySelector('#tbl');
    if (mode === 'pay') {
      tbl = ui.table(el, {
        caption: 'Payments', exportName: 'fitzone-payments', defaultSort: { key: 'date', dir: 'desc' }, toolbar: range, searchPlaceholder: 'Search member, receipt or plan',
        getRows: () => { const f = el.querySelector('#from') && el.querySelector('#from').value, t = el.querySelector('#to') && el.querySelector('#to').value; return db.all('payments').filter((p) => u.inRange(p.date, f, t)); },
        filters: [{ id: 'method', label: 'Methods', key: 'method', options: B.METHODS }, { id: 'status', label: 'Status', key: 'status', options: ['Paid', 'Partial'] }],
        columns: [{ key: 'id', label: 'Payment ID' }, { key: 'receiptNo', label: 'Receipt' }, { key: 'memberName', label: 'Member', render: (p) => `${A.memberLink(p.memberId, p.memberName)}<div class="text-xs" style="color:var(--muted)">${p.memberId}</div>` }, { key: 'planName', label: 'Plan' }, { key: 'total', label: 'Total', num: true, render: (p) => u.money(p.total), csv: (p) => p.total }, { key: 'discount', label: 'Discount', num: true, render: (p) => u.money(p.discount), csv: (p) => p.discount }, { key: 'paid', label: 'Paid', num: true, render: (p) => `<b>${u.money(p.paid)}</b>`, csv: (p) => p.paid }, { key: 'remaining', label: 'Remaining', num: true, render: (p) => p.remaining ? `<span style="color:var(--bad)">${u.money(p.remaining)}</span>` : u.money(0), csv: (p) => p.remaining }, { key: 'method', label: 'Method' }, { key: 'date', label: 'Date', render: (p) => u.fmtDate(p.date), csv: (p) => p.date }, { key: 'status', label: 'Status', render: (p) => ui.status(p.status) }],
        actions: (p) => [{ id: 'receipt', icon: 'receipt-text', label: 'View receipt' }, { id: 'print', icon: 'printer', label: 'Print receipt' }, ...(ctx.canDelete ? [{ id: 'void', icon: 'ban', label: 'Void payment', tone: 'danger' }] : [])],
        onAction: async (a, p) => { if (a === 'receipt') act.receipt(p.id); if (a === 'print') u.printHTML(act.receiptHTML(p)); if (a === 'void' && await A.confirmDelete('this payment', `Voiding ${p.receiptNo} (${u.money(p.paid)}) puts that amount back on the member’s balance. This cannot be undone.`)) { B.voidPayment(p.id); ui.toast('Payment voided.', 'success'); tbl.refresh(); cards(); } },
        emptyTitle: 'No payments yet', emptyText: 'Record a payment to generate a receipt.',
      });
      el.querySelectorAll('#from,#to').forEach((i) => i.addEventListener('change', () => tbl.refresh()));
    } else {
      tbl = ui.table(el, {
        caption: 'Outstanding balances', exportName: 'fitzone-outstanding', defaultSort: { key: '_b', dir: 'desc' }, searchPlaceholder: 'Search member or plan',
        getRows: () => { const pays = db.all('payments'); return db.all('subscriptions').filter((s) => B.balance(s, pays) > 0).map((s) => { const m = db.get('members', s.memberId); return Object.assign(s, { _b: B.balance(s, pays), _paid: B.paidFor(s.id, pays), _phone: m ? m.phone : '' }); }); },
        columns: [{ key: 'memberName', label: 'Member', render: (s) => A.memberLink(s.memberId, s.memberName) }, { key: '_phone', label: 'Phone' }, { key: 'planName', label: 'Plan' }, { key: 'start', label: 'Started', render: (s) => u.fmtDate(s.start), csv: (s) => s.start }, { key: 'due', label: 'Due', num: true, render: (s) => u.money(s.due), csv: (s) => s.due }, { key: '_paid', label: 'Paid', num: true, render: (s) => u.money(s._paid), csv: (s) => s._paid }, { key: '_b', label: 'Outstanding', num: true, render: (s) => `<b style="color:var(--bad)">${u.money(s._b)}</b>`, csv: (s) => s._b }],
        actions: ctx.canEdit ? [{ id: 'collect', icon: 'wallet', label: 'Record payment' }] : null,
        onAction: (a, s) => act.paymentDialog({ memberId: s.memberId, subscriptionId: s.id, onDone: () => { tbl.refresh(); cards(); } }),
        emptyIcon: 'party-popper', emptyTitle: 'Nothing outstanding', emptyText: 'Every active subscription is paid in full.',
      });
    }
  }
  ui.tabs(main.querySelector('#tabs'), [{ id: 'pay', label: 'Payment records' }, { id: 'out', label: 'Outstanding balances' }], (t) => { mode = t; build(); }, mode);
  cards(); build();
  const done = () => { tbl.refresh(); cards(); };
  const add = main.querySelector('#add'); if (add) add.addEventListener('click', () => act.paymentDialog({ onDone: done }));
  if (q.get('new') === '1' && ctx.canEdit) act.paymentDialog({ memberId: q.get('member') || '', onDone: done });
});
