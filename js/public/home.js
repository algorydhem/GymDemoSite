/* Homepage: contact strip and newsletter-free CTA wiring. Sections are rendered by app.js via data-render. */
(function (FZ) {
  FZ.pages = FZ.pages || {};
  FZ.pages.home = () => {
    const el = document.getElementById('home-contact'); if (el) FZ.site.R.contactInfo(el);
    const map = document.getElementById('map-ph'); if (map) map.innerHTML = `<div style="padding:2rem"><i data-lucide="map" style="width:2.2rem;height:2.2rem;margin:0 auto .5rem;color:var(--brand)"></i><b>Map placeholder</b><p class="text-sm">${FZ.u.esc(FZ.settings().address)}</p><a class="btn btn-outline btn-sm" style="margin-top:.8rem" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(FZ.settings().address)}">Open in Google Maps</a></div>`;
  };
  FZ.pages.contact = FZ.pages.home;
})(window.FZ);
