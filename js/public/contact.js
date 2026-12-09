/* Contact form: validated, rate-limited, saved to the inquiries collection. */
(function (FZ) {
  const u = FZ.u, ui = FZ.ui; const prev = FZ.pages.contact;
  FZ.pages.contact = (s, c) => {
    if (prev) prev(s, c);
    const form = document.getElementById('contact-form'); if (!form) return; let last = 0;
    const fields = [{ name: 'name', label: 'Name', required: true }, { name: 'phone', label: 'Phone', type: 'tel', required: true }, { name: 'email', label: 'Email', type: 'email' }, { name: 'subject', label: 'Subject', required: true }, { name: 'message', label: 'Message', type: 'textarea', required: true, minlength: 10 }];
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const { values, errors } = ui.readForm(form, fields); ui.showErrors(form, errors); if (Object.keys(errors).length) return;
      if (form.elements.website && form.elements.website.value) return; // honeypot caught a bot: silently ignore
      if (Date.now() - last < 8000) return ui.toast('Please wait a few seconds before sending another message.', 'warn');
      try { const q = FZ.db.insert('inquiries', Object.assign({}, values, { date: u.today(), status: 'New', notes: '', memberId: '', source: 'Contact form' })); last = Date.now(); form.reset(); form.hidden = true; const ok = document.getElementById('contact-ok'); ok.hidden = false; ok.querySelector('[data-ref]').textContent = q.id; ok.focus(); ui.icons(); }
      catch (err) { ui.showErrors(form, err.errors || { _: err.message }); }
    });
    const again = document.getElementById('contact-again'); if (again) again.addEventListener('click', () => { form.hidden = false; document.getElementById('contact-ok').hidden = true; form.elements.name.focus(); });
  };
})(window.FZ);
