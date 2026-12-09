# FitZone Gym: website and management system

A premium gym website plus a full management console, built with **HTML5, Tailwind CSS (CDN), vanilla JavaScript (ES6+), Chart.js and Lucide icons**. No framework, no backend, no build step. All data lives in the browser's `localStorage`.

> **Frontend demo only.** Login and data storage run entirely in the browser. Anyone with access to the device can read or change them. Do not use real passwords, real member data or real medical information. See [Known limitations](#known-limitations).

## Quick start

```bash
cd fitzone-gym
python3 -m http.server 8080      # or: npx serve .
# open http://localhost:8080
```

The scripts are classic (non-module) scripts, so double-clicking `index.html` also works. A local server is still recommended.
You need an internet connection the first time for the Tailwind, Lucide, Chart.js and Google Fonts CDNs, and for the sample photos (Unsplash). If a photo fails to load, a branded placeholder is shown instead.

| URL | What |
|---|---|
| `/index.html` | Public website |
| `/registration.html` | Membership application |
| `/admin/` | Management console (redirects to the dashboard or login) |

## Demo logins

| Role | Email | Password | Can access |
|---|---|---|---|
| Admin | admin@fitzone.com | admin123 | Everything, including deletes |
| Trainer | trainer@fitzone.com | trainer123 | Dashboard, members (view), classes (view), attendance, workout plans, diet plans, equipment (view) |
| Receptionist | reception@fitzone.com | reception123 | Members, plans (view), subscriptions, payments, classes, attendance, inquiries. No deletes |

The login page has click-to-fill buttons for these. Five wrong attempts lock the form for 30 seconds.

## Folder structure

```
fitzone-gym/
├── index.html about.html memberships.html trainers.html
├── classes.html gallery.html contact.html registration.html
├── admin/              login + 18 console pages (dashboard, members, member-detail, ...)
├── css/styles.css      one design system shared by site and console (light + dark)
├── js/
│   ├── utils.js        dates (local time), money, CSV, image resize, escaping
│   ├── storage.js      the ONLY file that touches localStorage: CRUD, IDs, validation, backup
│   ├── seed.js         realistic, internally consistent sample data
│   ├── business.js     all membership / payment / finance / attendance rules
│   ├── notifications.js  toasts + confirmation dialogs
│   ├── components.js   modal, form validation, data table, charts, badges
│   ├── auth.js         demo login, roles, access map
│   ├── shell.js        admin sidebar, topbar, global search, notifications bell
│   ├── app.js          public header/footer and data-driven sections
│   ├── public/         home.js, contact.js, registration.js
│   └── admin/          one module per console page + actions.js (shared dialogs)
└── assets/             images, icons, uploads (uploaded images are stored as data URLs)
```

## What is included

**Public site:** hero with a live "Today at FitZone" class panel, stats computed from your data, programs, plans, trainers, testimonials, gallery with keyboard-friendly lightbox and category filters, article reader, FAQ, contact section, About, Memberships, Trainers, Classes (filters + weekly timetable), Contact (validated form, spam honeypot, rate limit) and a Membership Registration form (validation, duplicate detection, unique member ID, printable confirmation).

**Admin console (18 modules):** Dashboard (8 stat cards, expiry alerts, 4 charts, 5 tables) · Members (search, status/plan/payment filters, CSV export, full profile with 7 sections) · Membership Plans · Subscriptions (renew, change plan, extend, suspend, cancel, history) · Payments (partial/full, outstanding balances, receipts, print, CSV, void) · Trainers · Employees (salary payments feed Expenses) · Classes & Schedules (capacity enforcement, roster, weekly view) · Attendance (members, trainers, employees, daily report) · Workout Plans · Diet Plans (live macro totals) · Equipment (maintenance log + reminders) · Expenses (cash vs billed profit) · Reports (11 reports, date ranges, charts, CSV, print) · Website Management (hero, about, services, programs, gallery, testimonials, FAQs, articles, contact/hours/social) · Inquiries (status, internal notes, convert to member) · Settings (gym info + logo, currency, date format, dark mode, dashboard widgets, JSON export/import, restore sample data, clear records, password change).

**Extras beyond the brief:** dark mode, global search (press `/`), notification bell, image upload with automatic resizing, role-based read-only modes, live price/expiry preview in dialogs, storage-usage meter, and graceful image fallbacks.

## Business rules (enforced in `js/business.js`)

* **Expired is computed, never trusted.** A member whose expiry date has passed is *Expired* and is excluded from active counts, check-ins and class registration. Suspended, Pending and Cancelled are stored states.
* **Renewal creates a new subscription record.** Nothing auto-renews; every renewal needs an explicit confirmation dialog. Renewals start the day the current term ends, so no days are lost.
* **Expiry** = start date + plan duration. Plan changes can carry over remaining days. Extensions are logged as free history entries.
* **Payments** snapshot the plan, total, discount and remaining balance at the time of payment. Partial payments reduce the balance exactly; overpayment is rejected. Voiding re-derives later balances.
* **Deleting a member keeps subscriptions and payments** (they carry a name snapshot). Attendance, workout/diet plans and class registrations are removed. Plans that have subscriptions cannot be deleted, only deactivated.
* **Recorded revenue vs cash collected:** *Recorded (billed)* = value of plans started in the period. *Collected* = payments actually received. *Net profit* is shown on both bases; the cash basis is the headline.
* **Attendance:** one record per person per day; only active members can check in; check-out cannot precede check-in.
* **Dates use local time.** The earlier prototype used UTC and could show the wrong day in Pakistan before 5 AM.
* IDs come from persistent counters, so a deleted ID is never reused.

## LocalStorage collections

`fitzone_members`, `fitzone_membership_plans`, `fitzone_subscriptions`, `fitzone_payments`, `fitzone_trainers`, `fitzone_employees`, `fitzone_classes`, `fitzone_attendance`, `fitzone_workout_plans`, `fitzone_diet_plans`, `fitzone_equipment`, `fitzone_expenses`, `fitzone_inquiries`, `fitzone_website_content`, `fitzone_settings`, `fitzone_users` (plus `fitzone_meta` for the schema version and ID counters, and `fitzone_session`).

Corrupted entries are backed up under `fitzone_corrupt_*` and reset instead of crashing the app. If data from an older, incompatible version is found, it is replaced by fresh sample data on first load (export first if you need it).

## Testing checklist

- [ ] Public: every nav link works on desktop and in the mobile drawer; gallery lightbox opens, arrows and Esc work
- [ ] Register a member at `/registration.html` (try empty form, bad phone, duplicate phone) → get an `FZ-xxxx` ID
- [ ] Log in as admin → the new member appears as *Pending*; approve it
- [ ] Assign a plan with a partial payment → balance equals total minus paid; record the rest → status *Paid*
- [ ] Try to pay more than the balance → rejected
- [ ] Open a receipt → print preview shows only the receipt
- [ ] Renew an expiring member → new history row, expiry moves forward
- [ ] Check in an expired member → blocked; check in twice → blocked
- [ ] Fill a class to capacity → next registration blocked
- [ ] Delete a member → their payments remain in Payments and Reports
- [ ] Change a plan price on Website/Plans → public Memberships page updates
- [ ] Reports: each of the 11 reports loads, exports CSV and prints
- [ ] Settings → export JSON, restore sample data, import the export again
- [ ] Log in as Trainer / Receptionist → restricted pages show "no access"
- [ ] Toggle dark mode; resize to 375 px wide; check the browser console is clean

## Known limitations

* **Not secure.** Passwords are stored in plain text in the browser; roles are enforced only in JavaScript and can be bypassed from dev tools. Never ship this auth to production.
* **Single browser, single user.** Data lives in one browser profile (about 5 MB limit). There is no multi-device sync or real multi-user concurrency; two tabs are kept in sync, but last write wins.
* No email/SMS, no online payments, no real PDF generation (printing uses the browser's print dialog).
* Uploaded images are stored as resized data URLs in localStorage, so large galleries consume the quota quickly.
* Tailwind, icons, charts, fonts and sample photos load from CDNs, so first load needs internet.
* Public membership applications are stored only in your browser, so a visitor's submission is visible to the admin only on the same browser. A real deployment needs a backend.

## Moving to a real backend (e.g. Django REST Framework)

`js/storage.js` is the single data boundary and every collection already uses string IDs and foreign keys (`memberId`, `planId`, `subscriptionId`, `trainerId`). Replace its CRUD functions with `fetch` calls (the rest of the app calls `FZ.db.*` and `FZ.biz.*`), move `js/business.js` rules into serializers/services, and replace `auth.js` with token or session authentication.
