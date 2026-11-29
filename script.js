/* =====================================================================
   CourierPro - Courier Management System
   Task WD-LOG-006 · Frontend only · No database
   All data lives in JavaScript objects and is saved to localStorage.
   ===================================================================== */
'use strict';

/* ---------------------------------------------------------------
   1. CONSTANTS & HELPERS
---------------------------------------------------------------- */
const KEY = 'courierpro_v1';

// The five courier statuses required by the task
const STATUS_LIST = [
  { key: 'pending',          label: 'Pending',          icon: '📋' },
  { key: 'in-transit',       label: 'In Transit',       icon: '🔄' },
  { key: 'out-for-delivery', label: 'Out for Delivery', icon: '📍' },
  { key: 'delivered',        label: 'Delivered',        icon: '✅' },
  { key: 'cancelled',        label: 'Cancelled',        icon: '❌' }
];
const STATUS = Object.fromEntries(STATUS_LIST.map(s => [s.key, s]));
const FLOW = ['pending', 'in-transit', 'out-for-delivery', 'delivered'];
const NOTES = {
  'pending': 'Booking created, awaiting pickup',
  'in-transit': 'Shipment picked up and on the way',
  'out-for-delivery': 'Out for final delivery',
  'delivered': 'Delivered successfully',
  'cancelled': 'Booking cancelled'
};
const PAGES = ['dashboard', 'bookings', 'track', 'personnel', 'routes', 'billing', 'customers', 'reports'];
const TITLES = {
  dashboard: 'Dashboard', bookings: 'Booking Management', track: 'Shipment Tracking',
  personnel: 'Delivery Personnel', routes: 'Route Management', billing: 'Billing & Invoicing',
  customers: 'Customer Management', reports: 'Reports & Analytics'
};
const GST = 0.18;

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Escape user text before putting it in innerHTML (prevents XSS)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const today = () => new Date().toISOString().slice(0, 10);
const now = () => new Date().toISOString();
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtDT = d => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const nextId = arr => Math.max(0, ...arr.map(x => x.id)) + 1;
const badge = key => `<span class="badge s-${key}">${STATUS[key].icon} ${STATUS[key].label}</span>`;
const plainBadge = text => `<span class="badge b-${esc(String(text).replace(/\s+/g, '-'))}">${esc(text)}</span>`;
const initials = n => n.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
// Simple pricing rule: base ₹50 + ₹60/kg, Express costs 1.6x
const calcAmount = (kg, service) => Math.round((50 + kg * 60) * (service === 'Express' ? 1.6 : 1) * 100) / 100;

/* ---------------------------------------------------------------
   2. DATA STORE (JavaScript arrays/objects + localStorage)
---------------------------------------------------------------- */
let db;

function buildHistory(status, date) {
  const seq = status === 'cancelled' ? ['pending', 'cancelled'] : FLOW.slice(0, FLOW.indexOf(status) + 1);
  return seq.map((s, i) => ({
    status: s,
    at: new Date(`${date}T${String(9 + i * 3).padStart(2, '0')}:00:00`).toISOString(),
    note: NOTES[s]
  }));
}

function seed() {
  const b = (id, sender, receiver, address, weight, service, personnelId, status, date) => {
    const amount = calcAmount(weight, service);
    return {
      id, tracking: 'CR-2026-' + String(id).padStart(3, '0'), sender, receiver, address,
      weight, service, personnelId, status, amount, date, history: buildHistory(status, date)
    };
  };
  const bookings = [
    b(1, 'John Smith', 'Sarah Johnson', '12 Anna Salai, Chennai', 2.5, 'Standard', 1, 'in-transit', '2026-11-25'),
    b(2, 'Amazon', 'Rajesh Kumar', '45 MG Road, Bengaluru', 1.2, 'Express', 2, 'delivered', '2026-11-22'),
    b(3, 'Flipkart', 'Meena Iyer', '8 Gandhi Nagar, Coimbatore', 3.8, 'Standard', 4, 'out-for-delivery', '2026-11-26'),
    b(4, 'Priya Das', 'Karthik Raja', '77 Beach Road, Puducherry', 0.6, 'Express', null, 'pending', '2026-11-27'),
    b(5, 'Rahul Verma', 'Anita Desai', '3 Park Street, Kolkata', 5.0, 'Standard', 1, 'delivered', '2026-11-18'),
    b(6, 'Myntra', 'Divya Nair', '21 Marine Drive, Kochi', 1.9, 'Standard', 2, 'cancelled', '2026-11-20'),
    b(7, 'Tech Mart', 'Suresh Babu', '56 Temple Street, Madurai', 7.4, 'Standard', 4, 'delivered', '2026-10-28'),
    b(8, 'Sarah Johnson', 'John Smith', '9 Lake View, Hyderabad', 2.1, 'Express', 1, 'delivered', '2026-10-15'),
    b(9, 'Book World', 'Anita Desai', '3 Park Street, Kolkata', 4.2, 'Standard', 2, 'delivered', '2026-09-30'),
    b(10, 'Amazon', 'Meena Iyer', '8 Gandhi Nagar, Coimbatore', 0.9, 'Express', 4, 'delivered', '2026-09-12')
  ];
  const invoices = bookings.filter(x => x.status !== 'cancelled' && x.status !== 'pending').map((x, i) => ({
    id: 1001 + i, bookingId: x.id, amount: x.amount,
    status: x.status === 'delivered' ? 'Paid' : 'Unpaid', date: x.date
  }));
  return {
    users: [{ name: 'Admin', email: 'admin@courierpro.in', password: 'admin123' }], // demo only
    session: null,
    theme: 'light',
    bookings,
    invoices,
    personnel: [
      { id: 1, name: 'Rahul Sharma', contact: '+91 98765 43210', vehicle: 'TN-01-AB-1234', status: 'Active' },
      { id: 2, name: 'Priya Nair', contact: '+91 98765 11122', vehicle: 'TN-09-CD-5678', status: 'Active' },
      { id: 3, name: 'Arjun Mehta', contact: '+91 91234 56780', vehicle: 'TN-22-EF-9012', status: 'On Leave' },
      { id: 4, name: 'Kavya Iyer', contact: '+91 99887 76655', vehicle: 'TN-10-GH-3456', status: 'Active' }
    ],
    routes: [
      { id: 1, name: 'Route A – Chennai Central', stops: ['T Nagar', 'Anna Nagar', 'Adyar', 'Velachery'], personnelId: 1, distance: 42, status: 'Active' },
      { id: 2, name: 'Route B – South Corridor', stops: ['Tambaram', 'Chengalpattu', 'Puducherry'], personnelId: 2, distance: 155, status: 'Planned' },
      { id: 3, name: 'Route C – Western Belt', stops: ['Coimbatore', 'Tiruppur', 'Erode'], personnelId: 4, distance: 130, status: 'Active' }
    ],
    customers: [
      { id: 1, name: 'John Smith', email: 'john@example.com', phone: '+91 90000 11111', address: '12 Anna Salai, Chennai', preference: 'Standard' },
      { id: 2, name: 'Sarah Johnson', email: 'sarah@example.com', phone: '+91 90000 22222', address: '9 Lake View, Hyderabad', preference: 'Express' },
      { id: 3, name: 'Rajesh Kumar', email: 'rajesh@example.com', phone: '+91 90000 33333', address: '45 MG Road, Bengaluru', preference: 'Standard' },
      { id: 4, name: 'Meena Iyer', email: 'meena@example.com', phone: '+91 90000 44444', address: '8 Gandhi Nagar, Coimbatore', preference: 'Express' },
      { id: 5, name: 'Anita Desai', email: 'anita@example.com', phone: '+91 90000 55555', address: '3 Park Street, Kolkata', preference: 'Standard' }
    ]
  };
}

function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* storage blocked: app still works in memory */ } }
function load() {
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
  if (!db || !Array.isArray(db.bookings)) { db = seed(); save(); }
}

/* ---------------------------------------------------------------
   3. UI UTILITIES: toast, modal, form fields
---------------------------------------------------------------- */
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

function field(f, v = '') {
  const req = f.required ? 'required' : '';
  let input;
  if (f.type === 'select') {
    input = `<select name="${f.name}" ${req}>${f.options.map(([val, lab]) =>
      `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(lab)}</option>`).join('')}</select>`;
  } else if (f.type === 'textarea') {
    input = `<textarea name="${f.name}" rows="3" ${req} placeholder="${esc(f.placeholder || '')}">${esc(v)}</textarea>`;
  } else {
    input = `<input name="${f.name}" type="${f.type || 'text'}" value="${esc(v)}" ${req}
      ${f.step ? `step="${f.step}"` : ''} ${f.min != null ? `min="${f.min}"` : ''} placeholder="${esc(f.placeholder || '')}">`;
  }
  return `<label class="field ${f.full ? 'full' : ''}"><span>${esc(f.label)}${f.required ? ' *' : ''}</span>${input}</label>`;
}

function openModal(title, bodyHtml, { onSubmit, submitText = 'Save', closeText = 'Cancel', wide = false } = {}) {
  $('#modalRoot').innerHTML = `
    <div class="modal-backdrop">
      <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-head"><h3>${esc(title)}</h3><button type="button" class="icon-btn no-print" data-act="closeModal" aria-label="Close">✕</button></div>
        <form id="modalForm">
          <div class="modal-body">${bodyHtml}</div>
          <div class="modal-foot no-print">
            <button type="button" class="btn ghost" data-act="closeModal">${esc(closeText)}</button>
            ${onSubmit ? `<button class="btn primary" type="submit">${esc(submitText)}</button>` : ''}
          </div>
        </form>
      </div>
    </div>`;
  const form = $('#modalForm');
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!onSubmit) return;
    if (onSubmit(Object.fromEntries(new FormData(form)), form) !== false) closeModal();
  });
  const first = form.querySelector('input:not([type=checkbox]),select,textarea');
  if (first) first.focus();
}
function closeModal() { $('#modalRoot').innerHTML = ''; document.body.classList.remove('print-modal'); }

function formModal(title, fields, values, onSave) {
  openModal(title, `<div class="form-grid">${fields.map(f => field(f, values[f.name])).join('')}</div>`, { onSubmit: onSave });
}

function barRows(rows, max) {
  const top = max || Math.max(1, ...rows.map(r => r.value));
  return rows.map(r => `
    <div class="bar-row"><span>${esc(r.label)}</span>
      <div class="bar"><i style="width:${Math.round(r.value / top * 100)}%"></i></div>
      <b>${esc(r.display ?? r.value)}</b></div>`).join('') || '<p class="hint">No data yet.</p>';
}

function toCSV(rows) {
  // Prefix risky cells (=,+,-,@) so spreadsheets don't run them as formulas
  const safe = c => { let s = String(c ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  return rows.map(r => r.map(safe).join(',')).join('\n');
}
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------------------------------------------------------------
   4. LOOKUP HELPERS
---------------------------------------------------------------- */
const personName = id => (db.personnel.find(p => p.id === id) || {}).name || 'Unassigned';
const bookingById = id => db.bookings.find(b => b.id === id);
const invoiceTotal = inv => Math.round(inv.amount * (1 + GST) * 100) / 100;
const isActive = b => b.status !== 'delivered' && b.status !== 'cancelled';
function nextTracking() {
  const n = Math.max(0, ...db.bookings.map(b => parseInt(b.tracking.split('-')[2], 10) || 0)) + 1;
  return 'CR-2026-' + String(n).padStart(3, '0');
}
function pushStatus(b, status, note) {
  b.status = status;
  b.history.push({ status, at: now(), note: note || NOTES[status] });
  // Bonus: simulated SMS/email notification
  toast(`📲 SMS sent to ${b.receiver}: ${b.tracking} is now "${STATUS[status].label}"`);
}
function monthlyRevenue() {
  const m = {};
  db.bookings.filter(b => b.status !== 'cancelled').forEach(b => { const k = b.date.slice(0, 7); m[k] = (m[k] || 0) + b.amount; });
  return Object.keys(m).sort().slice(-6).map(k => ({
    label: new Date(k + '-01').toLocaleString('en-IN', { month: 'short', year: '2-digit' }),
    value: m[k], display: '₹' + Math.round(m[k]).toLocaleString('en-IN')
  }));
}

/* ---------------------------------------------------------------
   5. RENDERERS (one per page)
---------------------------------------------------------------- */
const R = {};

/* ----- Dashboard ----- */
R.dashboard = () => {
  const bs = db.bookings;
  const count = s => bs.filter(b => b.status === s).length;
  const revenue = bs.filter(b => b.status !== 'cancelled').reduce((t, b) => t + b.amount, 0);
  const cards = [
    ['📦', 'Total bookings', bs.length],
    ['🔄', 'In transit', count('in-transit') + count('out-for-delivery')],
    ['✅', 'Delivered', count('delivered')],
    ['📋', 'Pending pickup', count('pending')],
    ['💰', 'Revenue', money(revenue)]
  ];
  $('#statCards').innerHTML = cards.map(([i, l, v]) => `
    <div class="stat"><div class="stat-icon">${i}</div><div><div class="stat-label">${l}</div><div class="stat-value">${v}</div></div></div>`).join('');
  $('#statusChart').innerHTML = barRows(STATUS_LIST.map(s => ({ label: s.icon + ' ' + s.label, value: count(s.key) })), Math.max(1, bs.length));
  $('#dashRevenue').innerHTML = barRows(monthlyRevenue());
  $('#recentBody').innerHTML = [...bs].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 6).map(b => `
    <tr><td class="mono">${esc(b.tracking)}</td><td>${esc(b.sender)} → ${esc(b.receiver)}</td>
    <td>${badge(b.status)}</td><td>${money(b.amount)}</td><td>${fmtDate(b.date)}</td></tr>`).join('')
    || '<tr><td colspan="5" class="empty">No bookings yet</td></tr>';
};

/* ----- Bookings ----- */
R.bookings = () => {
  const sel = $('#bookingFilter');
  if (!sel.options.length) {
    sel.innerHTML = '<option value="">All statuses</option>' + STATUS_LIST.map(s => `<option value="${s.key}">${s.label}</option>`).join('');
  }
  const q = $('#bookingSearch').value.trim().toLowerCase();
  const f = sel.value;
  const rows = db.bookings
    .filter(b => (!f || b.status === f) &&
      (!q || [b.tracking, b.sender, b.receiver, b.address].some(x => x.toLowerCase().includes(q))))
    .sort((a, b) => b.id - a.id);
  $('#bookingsBody').innerHTML = rows.map(b => `
    <tr>
      <td class="mono">${esc(b.tracking)}</td>
      <td>${esc(b.sender)} → ${esc(b.receiver)}<div class="sub">${esc(b.address)}</div></td>
      <td>${b.weight} kg<div class="sub">${esc(b.service)}</div></td>
      <td>${esc(personName(b.personnelId))}</td>
      <td>${badge(b.status)}<br>
        <select class="status-select" data-id="${b.id}" aria-label="Change status">
          ${STATUS_LIST.map(s => `<option value="${s.key}" ${s.key === b.status ? 'selected' : ''}>${s.label}</option>`).join('')}
        </select></td>
      <td>${money(b.amount)}</td>
      <td>${fmtDate(b.date)}</td>
      <td><div class="actions">
        <button class="btn ghost" data-act="trackBooking" data-id="${b.id}">Track</button>
        <button class="btn ghost" data-act="editBooking" data-id="${b.id}">Edit</button>
        <button class="btn ghost" data-act="invoiceBooking" data-id="${b.id}">Invoice</button>
        <button class="btn ghost danger" data-act="deleteBooking" data-id="${b.id}">Delete</button>
      </div></td>
    </tr>`).join('') || '<tr><td colspan="8" class="empty">No bookings match your search</td></tr>';
};

function bookingFields() {
  return [
    { name: 'sender', label: 'Sender name', required: true },
    { name: 'receiver', label: 'Receiver name', required: true },
    { name: 'address', label: 'Delivery address', required: true, full: true },
    { name: 'weight', label: 'Weight (kg)', type: 'number', step: '0.1', min: '0.1', required: true },
    { name: 'service', label: 'Service', type: 'select', options: [['Standard', 'Standard'], ['Express', 'Express']] },
    { name: 'personnelId', label: 'Assign courier', type: 'select', options: [['', 'Unassigned'], ...db.personnel.map(p => [p.id, p.name])] },
    { name: 'status', label: 'Status', type: 'select', options: STATUS_LIST.map(s => [s.key, s.label]) },
    { name: 'amount', label: 'Amount (₹) – blank = auto', type: 'number', step: '0.01', min: '0' },
    { name: 'date', label: 'Booking date', type: 'date', required: true }
  ];
}

function bookingModal(id) {
  const ex = id ? bookingById(id) : null;
  const vals = ex ? { ...ex, personnelId: ex.personnelId ?? '' }
                  : { service: 'Standard', status: 'pending', date: today(), personnelId: '' };
  formModal(ex ? 'Edit booking ' + ex.tracking : 'New booking', bookingFields(), vals, d => {
    const weight = parseFloat(d.weight);
    const rec = {
      sender: d.sender.trim(), receiver: d.receiver.trim(), address: d.address.trim(),
      weight, service: d.service, personnelId: d.personnelId ? +d.personnelId : null,
      amount: d.amount !== '' ? parseFloat(d.amount) : calcAmount(weight, d.service), date: d.date
    };
    if (ex) {
      const changed = ex.status !== d.status;
      Object.assign(ex, rec);
      if (changed) pushStatus(ex, d.status);
      toast('Booking updated');
    } else {
      const nb = { id: nextId(db.bookings), tracking: nextTracking(), ...rec, status: 'pending', history: [{ status: 'pending', at: now(), note: NOTES.pending }] };
      if (d.status !== 'pending') pushStatus(nb, d.status);
      db.bookings.push(nb);
      toast('Booking created: ' + nb.tracking);
    }
    save(); route();
  });
}

/* ----- Tracking ----- */
R.track = () => {
  const q = new URLSearchParams((location.hash.split('?')[1] || '')).get('no');
  if (q) { $('#trackInput').value = q; showTracking(q); }
};

function showTracking(num) {
  const b = db.bookings.find(x => x.tracking.toLowerCase() === num.trim().toLowerCase());
  const out = $('#trackResult');
  if (!b) { out.innerHTML = `<div class="card"><p class="banner">No shipment found for “${esc(num)}”. Check the tracking number and try again.</p></div>`; return; }
  const reached = FLOW.indexOf(b.status);
  const stepIcons = ['📋', '🔄', '📍', '✅'];
  out.innerHTML = `
    <div class="card">
      <div class="track-head">
        <div><h2 class="mono">${esc(b.tracking)}</h2>
          <div class="sub">${esc(b.sender)} → ${esc(b.receiver)} · ${esc(b.address)}</div>
          <div class="sub">${b.weight} kg · ${esc(b.service)} · Courier: ${esc(personName(b.personnelId))}</div></div>
        <div>${badge(b.status)}</div>
      </div>
      ${b.status === 'cancelled' ? '<div class="banner">❌ This booking was cancelled.</div>' : `
      <div class="progress">${FLOW.map((s, i) => `
        <div class="step ${i <= reached ? 'done' : ''}"><div class="dot">${i <= reached ? '✓' : stepIcons[i]}</div>${STATUS[s].label}</div>`).join('')}
      </div>`}
      <h2>Tracking history</h2>
      <ul class="timeline">${[...b.history].reverse().map(h => `
        <li><b>${STATUS[h.status].label}</b><div class="sub">${esc(h.note)} · ${fmtDT(h.at)}</div></li>`).join('')}
      </ul>
      ${isActive(b) ? `<button class="btn ghost no-print" data-act="simulateNext" data-id="${b.id}">▶ Simulate next live update</button>` : ''}
    </div>`;
}

/* ----- Personnel ----- */
R.personnel = () => {
  $('#personnelGrid').innerHTML = db.personnel.map(p => {
    const active = db.bookings.filter(b => b.personnelId === p.id && isActive(b)).length;
    const routes = db.routes.filter(r => r.personnelId === p.id).map(r => r.name.split('–')[0].trim());
    return `<div class="card">
      <div class="person-top"><span class="avatar">${esc(initials(p.name))}</span>
        <div><h3>${esc(p.name)}</h3>${plainBadge(p.status)}</div></div>
      <div class="meta">
        <div>📞 <b>${esc(p.contact)}</b></div>
        <div>🚚 Vehicle: <b>${esc(p.vehicle)}</b></div>
        <div>📦 Active deliveries: <b>${active}</b></div>
        <div>🗺️ Routes: <b>${esc(routes.join(', ') || 'None')}</b></div>
      </div>
      <div class="actions">
        <button class="btn ghost" data-act="assignPersonnel" data-id="${p.id}">Assign deliveries</button>
        <button class="btn ghost" data-act="editPersonnel" data-id="${p.id}">Edit</button>
        <button class="btn ghost danger" data-act="deletePersonnel" data-id="${p.id}">Delete</button>
      </div></div>`;
  }).join('') || '<div class="card"><p class="hint">No couriers yet. Add one to start assigning deliveries.</p></div>';
};

/* ----- Routes ----- */
R.routes = () => {
  $('#routesGrid').innerHTML = db.routes.map(r => `
    <div class="card">
      <div class="card-head"><h2>${esc(r.name)}</h2>${plainBadge(r.status)}</div>
      <div class="meta"><div>🛵 Courier: <b>${esc(personName(r.personnelId))}</b></div><div>📏 Distance: <b>${r.distance} km</b></div></div>
      <div class="stops">${r.stops.map(s => `<span class="stop">${esc(s)}</span>`).join('<span class="arrow">→</span>')}</div>
      <div class="actions">
        <button class="btn ghost" data-act="optimizeRoute" data-id="${r.id}">Optimize order</button>
        <button class="btn ghost" data-act="editRoute" data-id="${r.id}">Edit</button>
        <button class="btn ghost danger" data-act="deleteRoute" data-id="${r.id}">Delete</button>
      </div></div>`).join('') || '<div class="card"><p class="hint">No routes planned yet.</p></div>';
};

/* ----- Billing ----- */
R.billing = () => {
  const total = db.invoices.reduce((t, i) => t + invoiceTotal(i), 0);
  const paid = db.invoices.filter(i => i.status === 'Paid').reduce((t, i) => t + invoiceTotal(i), 0);
  $('#billingStats').innerHTML = [
    ['🧾', 'Invoices', db.invoices.length], ['💵', 'Total billed', money(total)],
    ['✅', 'Collected', money(paid)], ['⏳', 'Outstanding', money(total - paid)]
  ].map(([i, l, v]) => `<div class="stat"><div class="stat-icon">${i}</div><div><div class="stat-label">${l}</div><div class="stat-value">${v}</div></div></div>`).join('');
  $('#invoiceBody').innerHTML = [...db.invoices].sort((a, b) => b.id - a.id).map(inv => {
    const bk = bookingById(inv.bookingId);
    return `<tr>
      <td class="mono">INV-${inv.id}</td>
      <td class="mono">${bk ? esc(bk.tracking) : '—'}</td>
      <td>${bk ? esc(bk.sender) : '—'}</td>
      <td>${money(inv.amount)}</td><td>${money(inv.amount * GST)}</td><td><b>${money(invoiceTotal(inv))}</b></td>
      <td>${plainBadge(inv.status)}</td><td>${fmtDate(inv.date)}</td>
      <td><div class="actions">
        <button class="btn ghost" data-act="viewInvoice" data-id="${inv.id}">View</button>
        ${inv.status === 'Unpaid' ? `<button class="btn ghost" data-act="payInvoice" data-id="${inv.id}">Pay</button>` : ''}
        <button class="btn ghost danger" data-act="deleteInvoice" data-id="${inv.id}">Delete</button>
      </div></td></tr>`;
  }).join('') || '<tr><td colspan="9" class="empty">No invoices yet</td></tr>';
};

function invoiceHtml(inv) {
  const bk = bookingById(inv.bookingId) || {};
  return `<div class="invoice">
    <div class="invoice-head">
      <div><h3>📬 CourierPro</h3><div class="sub">Courier &amp; Parcel Services</div></div>
      <div style="text-align:right"><b class="mono">INV-${inv.id}</b><div class="sub">Date: ${fmtDate(inv.date)}</div>${plainBadge(inv.status)}</div>
    </div>
    <p><b>Billed to:</b> ${esc(bk.sender)}<br><b>Delivered to:</b> ${esc(bk.receiver)}, ${esc(bk.address)}</p>
    <table><thead><tr><th>Description</th><th>Qty</th><th style="text-align:right">Amount</th></tr></thead><tbody>
      <tr><td>${esc(bk.service)} courier – ${esc(bk.tracking)} (${bk.weight} kg)</td><td>1</td><td style="text-align:right">${money(inv.amount)}</td></tr>
      <tr><td>GST (18%)</td><td></td><td style="text-align:right">${money(inv.amount * GST)}</td></tr>
      <tr class="total"><td>Total</td><td></td><td style="text-align:right">${money(invoiceTotal(inv))}</td></tr>
    </tbody></table></div>`;
}

/* ----- Customers ----- */
const custShipments = c => db.bookings.filter(b => [b.sender, b.receiver].some(n => n.toLowerCase() === c.name.toLowerCase()));
R.customers = () => {
  const q = $('#customerSearch').value.trim().toLowerCase();
  $('#customerBody').innerHTML = db.customers
    .filter(c => !q || [c.name, c.email, c.phone, c.address].some(x => x.toLowerCase().includes(q)))
    .map(c => `<tr>
      <td><b>${esc(c.name)}</b></td><td>${esc(c.email)}</td><td>${esc(c.phone)}</td><td>${esc(c.address)}</td>
      <td>${esc(c.preference)}</td><td>${custShipments(c).length}</td>
      <td><div class="actions">
        <button class="btn ghost" data-act="customerHistory" data-id="${c.id}">History</button>
        <button class="btn ghost" data-act="editCustomer" data-id="${c.id}">Edit</button>
        <button class="btn ghost danger" data-act="deleteCustomer" data-id="${c.id}">Delete</button>
      </div></td></tr>`).join('') || '<tr><td colspan="7" class="empty">No customers found</td></tr>';
};

/* ----- Reports ----- */
R.reports = () => {
  const bs = db.bookings;
  const valid = bs.filter(b => b.status !== 'cancelled');
  const delivered = bs.filter(b => b.status === 'delivered').length;
  const revenue = valid.reduce((t, b) => t + b.amount, 0);
  const avgW = valid.length ? valid.reduce((t, b) => t + b.weight, 0) / valid.length : 0;
  $('#reportCards').innerHTML = [
    ['💰', 'Total revenue', money(revenue)],
    ['🎯', 'Delivery success', bs.length ? Math.round(delivered / bs.length * 100) + '%' : '0%'],
    ['⚖️', 'Avg. weight', avgW.toFixed(1) + ' kg'],
    ['🧮', 'Avg. per booking', money(valid.length ? revenue / valid.length : 0)]
  ].map(([i, l, v]) => `<div class="stat"><div class="stat-icon">${i}</div><div><div class="stat-label">${l}</div><div class="stat-value">${v}</div></div></div>`).join('');
  $('#reportRevenue').innerHTML = barRows(monthlyRevenue());
  $('#serviceChart').innerHTML = barRows(['Standard', 'Express'].map(s => ({ label: s, value: bs.filter(b => b.service === s).length })), Math.max(1, bs.length));
  $('#perfBody').innerHTML = db.personnel.map(p => {
    const mine = bs.filter(b => b.personnelId === p.id);
    const done = mine.filter(b => b.status === 'delivered').length;
    const act = mine.filter(isActive).length;
    return `<tr><td><b>${esc(p.name)}</b></td><td>${mine.length}</td><td>${done}</td><td>${act}</td>
      <td>${mine.length ? Math.round(done / mine.length * 100) + '%' : '—'}</td></tr>`;
  }).join('') || '<tr><td colspan="5" class="empty">No couriers</td></tr>';
};

/* ---------------------------------------------------------------
   6. ACTIONS (click handlers, wired with data-act attributes)
---------------------------------------------------------------- */
const A = {
  closeModal,
  toggleSidebar() { $('#sidebar').classList.toggle('open'); $('.scrim').classList.toggle('show'); },
  toggleTheme() { db.theme = db.theme === 'dark' ? 'light' : 'dark'; applyTheme(); save(); },
  logout() { db.session = null; save(); showAuth(); },
  resetData() {
    if (!confirm('Reset all data back to the demo sample data?')) return;
    const { users, session, theme } = db;           // keep accounts, login and theme
    db = seed(); db.users = users; db.session = session; db.theme = theme;
    save(); toast('Demo data restored'); route();
  },

  /* Bookings */
  addBooking() { bookingModal(); },
  editBooking(id) { bookingModal(+id); },
  deleteBooking(id) {
    const b = bookingById(+id);
    if (!b || !confirm(`Delete booking ${b.tracking}? Its invoices will be removed too.`)) return;
    db.bookings = db.bookings.filter(x => x.id !== b.id);
    db.invoices = db.invoices.filter(i => i.bookingId !== b.id);
    save(); toast('Booking deleted'); route();
  },
  trackBooking(id) { location.hash = '#track?no=' + encodeURIComponent(bookingById(+id).tracking); },
  invoiceBooking(id) { createInvoice(+id); },
  simulateNext(id) {
    const b = bookingById(+id); if (!b || !isActive(b)) return;
    pushStatus(b, FLOW[FLOW.indexOf(b.status) + 1]);
    save(); showTracking(b.tracking);
  },

  /* Personnel */
  addPersonnel() { personModal(); },
  editPersonnel(id) { personModal(+id); },
  deletePersonnel(id) {
    const p = db.personnel.find(x => x.id === +id);
    if (!p || !confirm(`Delete ${p.name}? Their bookings and routes will become unassigned.`)) return;
    db.personnel = db.personnel.filter(x => x.id !== p.id);
    db.bookings.forEach(b => { if (b.personnelId === p.id) b.personnelId = null; });
    db.routes.forEach(r => { if (r.personnelId === p.id) r.personnelId = null; });
    save(); toast('Courier deleted'); route();
  },
  assignPersonnel(id) {
    const p = db.personnel.find(x => x.id === +id);
    const list = db.bookings.filter(b => isActive(b) && (b.personnelId === null || b.personnelId === p.id));
    openModal('Assign deliveries to ' + p.name,
      list.length ? `<div class="check-list">${list.map(b => `
        <label class="check-item"><input type="checkbox" name="b" value="${b.id}" ${b.personnelId === p.id ? 'checked' : ''}>
        <span><b class="mono">${esc(b.tracking)}</b> · ${esc(b.receiver)}<div class="sub">${esc(b.address)}</div></span></label>`).join('')}</div>`
        : '<p class="hint">No unassigned active bookings available.</p>',
      {
        submitText: 'Save assignments',
        onSubmit: (d, form) => {
          const picked = new FormData(form).getAll('b').map(Number);
          list.forEach(b => { b.personnelId = picked.includes(b.id) ? p.id : null; });
          save(); toast('Assignments updated'); route();
        }
      });
  },

  /* Routes */
  addRoute() { routeModal(); },
  editRoute(id) { routeModal(+id); },
  deleteRoute(id) {
    const r = db.routes.find(x => x.id === +id);
    if (!r || !confirm(`Delete ${r.name}?`)) return;
    db.routes = db.routes.filter(x => x.id !== r.id); save(); toast('Route deleted'); route();
  },
  optimizeRoute(id) {
    const r = db.routes.find(x => x.id === +id);
    r.stops.sort((a, b) => a.localeCompare(b)); // simulated optimization (A–Z order)
    save(); toast('Stops re-ordered (simulated optimization)'); route();
  },

  /* Billing */
  addInvoice() {
    const open = db.bookings.filter(b => b.status !== 'cancelled' && !db.invoices.some(i => i.bookingId === b.id));
    if (!open.length) { toast('Every active booking already has an invoice'); return; }
    openModal('Generate invoice',
      `<label class="field"><span>Booking</span><select name="bookingId">${open.map(b =>
        `<option value="${b.id}">${esc(b.tracking)} – ${esc(b.sender)} (${money(b.amount)})</option>`).join('')}</select></label>`,
      { submitText: 'Generate', onSubmit: d => { createInvoice(+d.bookingId); } });
  },
  viewInvoice(id) {
    const inv = db.invoices.find(i => i.id === +id);
    openModal('Invoice INV-' + inv.id, invoiceHtml(inv) + '<p class="no-print" style="text-align:right"><button type="button" class="btn primary" data-act="printInvoice">🖨 Print / Save PDF</button></p>',
      { closeText: 'Close', wide: true });
  },
  printInvoice() { document.body.classList.add('print-modal'); window.print(); setTimeout(() => document.body.classList.remove('print-modal'), 500); },
  payInvoice(id) {
    const inv = db.invoices.find(i => i.id === +id);
    openModal('Pay INV-' + inv.id + ' (simulation)',
      `<p>Amount due: <b>${money(invoiceTotal(inv))}</b></p>
       <label class="field"><span>Payment method</span><select name="method"><option>UPI</option><option>Credit / Debit card</option><option>Net banking</option><option>Cash on pickup</option></select></label>
       <p class="hint">No real payment is processed – this is a demo of a payment gateway flow.</p>`,
      { submitText: 'Pay now', onSubmit: d => { inv.status = 'Paid'; save(); toast(`💳 Payment received via ${d.method}`); route(); } });
  },
  deleteInvoice(id) {
    if (!confirm('Delete this invoice?')) return;
    db.invoices = db.invoices.filter(i => i.id !== +id); save(); toast('Invoice deleted'); route();
  },

  /* Customers */
  addCustomer() { customerModal(); },
  editCustomer(id) { customerModal(+id); },
  deleteCustomer(id) {
    const c = db.customers.find(x => x.id === +id);
    if (!c || !confirm(`Delete customer ${c.name}?`)) return;
    db.customers = db.customers.filter(x => x.id !== c.id); save(); toast('Customer deleted'); route();
  },
  customerHistory(id) {
    const c = db.customers.find(x => x.id === +id);
    const list = custShipments(c);
    openModal('Delivery history – ' + c.name,
      list.length ? `<div class="table-wrap"><table><thead><tr><th>Tracking</th><th>Route</th><th>Status</th><th>Date</th></tr></thead><tbody>${list.map(b => `
        <tr><td class="mono">${esc(b.tracking)}</td><td>${esc(b.sender)} → ${esc(b.receiver)}</td><td>${badge(b.status)}</td><td>${fmtDate(b.date)}</td></tr>`).join('')}</tbody></table></div>`
        : '<p class="hint">No shipments found for this customer yet.</p>',
      { closeText: 'Close', wide: true });
  },

  /* Reports */
  exportBookings() {
    download('courierpro-bookings.csv', toCSV([
      ['Tracking', 'Sender', 'Receiver', 'Address', 'Weight (kg)', 'Service', 'Courier', 'Status', 'Amount (INR)', 'Date'],
      ...db.bookings.map(b => [b.tracking, b.sender, b.receiver, b.address, b.weight, b.service, personName(b.personnelId), STATUS[b.status].label, b.amount, b.date])
    ]));
  },
  exportRevenue() {
    download('courierpro-revenue.csv', toCSV([['Month', 'Revenue (INR)'], ...monthlyRevenue().map(r => [r.label, r.value.toFixed(2)])]));
  },
  printReport() { window.print(); }
};

function createInvoice(bookingId) {
  const b = bookingById(bookingId);
  if (db.invoices.some(i => i.bookingId === bookingId)) { toast('This booking already has an invoice'); return; }
  const inv = { id: nextId(db.invoices.length ? db.invoices : [{ id: 1000 }]), bookingId, amount: b.amount, status: 'Unpaid', date: today() };
  db.invoices.push(inv); save(); toast('Invoice INV-' + inv.id + ' generated');
  if (location.hash.startsWith('#billing')) route(); else location.hash = '#billing';
}

function personModal(id) {
  const ex = id ? db.personnel.find(p => p.id === id) : null;
  formModal(ex ? 'Edit courier' : 'Add courier', [
    { name: 'name', label: 'Full name', required: true },
    { name: 'contact', label: 'Contact number', type: 'tel', required: true },
    { name: 'vehicle', label: 'Vehicle number', required: true },
    { name: 'status', label: 'Status', type: 'select', options: ['Active', 'On Leave', 'Inactive'].map(s => [s, s]) }
  ], ex || { status: 'Active' }, d => {
    const rec = { name: d.name.trim(), contact: d.contact.trim(), vehicle: d.vehicle.trim(), status: d.status };
    if (ex) Object.assign(ex, rec); else db.personnel.push({ id: nextId(db.personnel), ...rec });
    save(); toast(ex ? 'Courier updated' : 'Courier added'); route();
  });
}

function routeModal(id) {
  const ex = id ? db.routes.find(r => r.id === id) : null;
  const vals = ex ? { ...ex, stops: ex.stops.join(', '), personnelId: ex.personnelId ?? '' } : { status: 'Planned', personnelId: '' };
  formModal(ex ? 'Edit route' : 'Add route', [
    { name: 'name', label: 'Route name', required: true, full: true },
    { name: 'stops', label: 'Stops (comma separated, in order)', type: 'textarea', required: true, full: true, placeholder: 'T Nagar, Anna Nagar, Adyar' },
    { name: 'personnelId', label: 'Assigned courier', type: 'select', options: [['', 'Unassigned'], ...db.personnel.map(p => [p.id, p.name])] },
    { name: 'distance', label: 'Distance (km)', type: 'number', min: '0', step: '0.1', required: true },
    { name: 'status', label: 'Status', type: 'select', options: ['Planned', 'Active', 'Completed'].map(s => [s, s]) }
  ], vals, d => {
    const stops = d.stops.split(',').map(s => s.trim()).filter(Boolean);
    if (!stops.length) { toast('Add at least one stop'); return false; }
    const rec = { name: d.name.trim(), stops, personnelId: d.personnelId ? +d.personnelId : null, distance: parseFloat(d.distance), status: d.status };
    if (ex) Object.assign(ex, rec); else db.routes.push({ id: nextId(db.routes), ...rec });
    save(); toast(ex ? 'Route updated' : 'Route added'); route();
  });
}

function customerModal(id) {
  const ex = id ? db.customers.find(c => c.id === id) : null;
  formModal(ex ? 'Edit customer' : 'Add customer', [
    { name: 'name', label: 'Full name', required: true },
    { name: 'email', label: 'Email', type: 'email', required: true },
    { name: 'phone', label: 'Phone', type: 'tel', required: true },
    { name: 'preference', label: 'Delivery preference', type: 'select', options: ['Standard', 'Express', 'Fragile handling', 'Evening delivery'].map(s => [s, s]) },
    { name: 'address', label: 'Address', required: true, full: true }
  ], ex || { preference: 'Standard' }, d => {
    const rec = { name: d.name.trim(), email: d.email.trim(), phone: d.phone.trim(), address: d.address.trim(), preference: d.preference };
    if (ex) Object.assign(ex, rec); else db.customers.push({ id: nextId(db.customers), ...rec });
    save(); toast(ex ? 'Customer updated' : 'Customer added'); route();
  });
}

/* ---------------------------------------------------------------
   7. ROUTER (hash based: #dashboard, #bookings, ...)
---------------------------------------------------------------- */
function route() {
  const page = (location.hash || '#dashboard').slice(1).split('?')[0];
  const p = PAGES.includes(page) ? page : 'dashboard';
  $$('.page').forEach(s => s.classList.toggle('active', s.id === p));
  $$('.nav-links a').forEach(a => a.classList.toggle('active', a.dataset.page === p));
  $('#pageTitle').textContent = TITLES[p];
  document.title = TITLES[p] + ' · CourierPro';
  R[p]();
  $('#sidebar').classList.remove('open'); $('.scrim').classList.remove('show');
  window.scrollTo(0, 0);
}

/* ---------------------------------------------------------------
   8. AUTH (simulated – stored in localStorage, demo only)
---------------------------------------------------------------- */
function applyTheme() { document.documentElement.dataset.theme = db.theme === 'dark' ? 'dark' : 'light'; }

function showAuth() { $('#auth').hidden = false; $('#app').hidden = true; }
function showApp() {
  const u = db.users.find(x => x.email === db.session);
  if (!u) return showAuth();
  $('#auth').hidden = true; $('#app').hidden = false;
  $('#userName').textContent = u.name;
  $('#userAvatar').textContent = initials(u.name);
  if (!location.hash) location.hash = '#dashboard';
  route();
}

$$('.tab').forEach(t => t.addEventListener('click', () => {
  $$('.tab').forEach(x => x.classList.toggle('active', x === t));
  $('#loginForm').hidden = t.dataset.tab !== 'login';
  $('#registerForm').hidden = t.dataset.tab !== 'register';
}));

$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  const u = db.users.find(x => x.email.toLowerCase() === d.email.trim().toLowerCase() && x.password === d.password);
  if (!u) { $('#loginError').textContent = 'Invalid email or password.'; return; }
  $('#loginError').textContent = '';
  db.session = u.email; save(); e.target.reset(); showApp();
});

$('#registerForm').addEventListener('submit', e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  if (db.users.some(x => x.email.toLowerCase() === d.email.trim().toLowerCase())) { $('#registerError').textContent = 'An account with this email already exists.'; return; }
  db.users.push({ name: d.name.trim(), email: d.email.trim(), password: d.password });
  db.session = d.email.trim(); save(); e.target.reset(); $('#registerError').textContent = ''; showApp();
});

/* ---------------------------------------------------------------
   9. GLOBAL EVENT WIRING
---------------------------------------------------------------- */
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-backdrop')) return closeModal();
  const el = e.target.closest('[data-act]');
  if (el && A[el.dataset.act]) A[el.dataset.act](el.dataset.id);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
document.addEventListener('change', e => {
  if (e.target.classList.contains('status-select')) {
    const b = bookingById(+e.target.dataset.id);
    if (b && b.status !== e.target.value) { pushStatus(b, e.target.value); save(); route(); }
  }
});
$('#bookingSearch').addEventListener('input', R.bookings);
$('#bookingFilter').addEventListener('change', R.bookings);
$('#customerSearch').addEventListener('input', R.customers);
$('#trackForm').addEventListener('submit', e => { e.preventDefault(); showTracking($('#trackInput').value); });
$('#quickTrack').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#quickTrackInput').value.trim();
  if (v) { location.hash = '#track?no=' + encodeURIComponent(v); $('#quickTrackInput').value = ''; }
});
window.addEventListener('hashchange', () => { if (!$('#app').hidden) route(); });

/* ---------------------------------------------------------------
   10. START
---------------------------------------------------------------- */
load();
applyTheme();
db.session ? showApp() : showAuth();
