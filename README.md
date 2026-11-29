# 📬 CourierPro – Courier Management System

A frontend-only courier & parcel management web app built with **HTML5, CSS3 and vanilla JavaScript**.
No database and no backend: all data lives in JavaScript arrays/objects and is saved in the browser's `localStorage`.

- **Internship task:** [Courier Management System – WD-LOG-006](https://www.freeinternships.in/web-development-internship/free-online-web-development-internship-courier-management-system-wd-log-006.php)
- **Company:** Data Alcott Systems
- **Student code:** DAS-LOG-006
- **Task submission blog:** https://www.freeinternships.in/blog/
- **Live website:** `<add your Netlify / GitHub Pages link here>`
- **YouTube demo:** `<add your video link here>`

## ✨ Features

### Core modules
| Module | What it does |
| --- | --- |
| **Login / Register** | Simulated authentication (demo account: `admin@courierpro.in` / `admin123`) |
| **Dashboard** | Shipment statistics, status chart, revenue by month, recent bookings |
| **Booking Management** | Create, read, update, delete bookings; search, filter by status, change status inline |
| **Shipment Tracking** | Look up by tracking number, progress bar and timeline history |
| **Delivery Personnel** | Add/edit/delete couriers and assign deliveries to them |
| **Route Management** | Plan routes with stops, assign a courier, "optimize" stop order |
| **Billing & Invoicing** | Generate invoices (18% GST), mark paid, print/save as PDF |
| **Customer Management** | Customer profiles, preferences, delivery history |
| **Reports** | Revenue, success rate, service mix, courier performance, CSV export |

### Courier statuses
📋 Pending → 🔄 In Transit → 📍 Out for Delivery → ✅ Delivered (or ❌ Cancelled)

### Bonus features
- Live tracking update simulation
- Simulated SMS notifications on every status change
- Payment gateway simulation
- Export reports to CSV, and print / save as PDF
- Dark mode toggle
- Fully responsive layout with hamburger menu

## 🎨 Design
Rose `#E11D48` · White `#FFFFFF` · Light Pink `#FCE4EC`, Inter font, sidebar navigation with a top bar.

## 🗂 Project structure
```
├── index.html   # page structure (all modules as sections)
├── style.css    # styling, responsive layout, dark mode, print styles
├── script.js    # data store, CRUD, tracking, billing, reports, router
└── README.md
```

## 🚀 Run locally
No build step needed. Either:
- double-click `index.html`, or
- run a local server: `python -m http.server 8000` and open http://localhost:8000

## 🌐 Deployment
Static site – deploy the repo root on **Netlify**, **GitHub Pages** or **Vercel** (no build command, publish directory `.`).

## 🧠 Data model (JavaScript objects)
- `bookings`: `{ id, tracking, sender, receiver, address, weight, service, personnelId, status, amount, date, history[] }`
- `personnel`: `{ id, name, contact, vehicle, status }`
- `routes`: `{ id, name, stops[], personnelId, distance, status }`
- `invoices`: `{ id, bookingId, amount, status, date }`
- `customers`: `{ id, name, email, phone, address, preference }`
- `users`: `{ name, email, password }` (demo only – never store plain passwords in real apps)

## 📚 Learning outcomes
- Structuring a multi-page app with semantic HTML and hash-based routing
- Responsive CSS with Grid/Flexbox and CSS variables (theming, dark mode)
- CRUD operations, search/filter and state management in vanilla JavaScript
- Persisting data with `localStorage`
- Escaping user input to avoid XSS, generating CSV downloads, print styles

## ⚠️ Notes
Authentication and payments are **simulated** for learning purposes only.
