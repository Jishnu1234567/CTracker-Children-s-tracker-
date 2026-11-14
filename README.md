# C-Tracker: Children's Safety & Location Tracker

C-Tracker is a MERN-stack web app that helps parents keep their children safe. A child's device shares its live
location. Parents see it on a map, draw **safe zones**, and get alerted when the child leaves one. A one-tap **SOS**
button emails every guardian and emergency contact with the child's location.

## Features

| Area | What it does |
|---|---|
| **Accounts & roles** | Register as *Parent* or *Child*; JWT login; an *Admin* account is created automatically from `.env`. |
| **Parent ↔ child linking** | A parent sends a request to the child's email; the child must **accept** it (consent-based). Either side can unlink. |
| **Live tracking** | The child turns on tracking; the browser's Geolocation API uploads the position (every 15–60 s or after 20 m of movement) with accuracy and battery level. |
| **Parent dashboard** | Family map with every child, online / last-seen status, battery, active-alert counts, flashing SOS banner. Refreshes every 10 s. |
| **Child tracking page** | Live marker, trail for the last hour / 24 h / 7 days, history table, Google Maps directions. |
| **Safe zones (geofencing)** | Parent clicks the map to create a circular zone (50 m–2 km). The server detects every exit/entry using the haversine formula, creates an alert and emails the parent. Zones can be paused or deleted. |
| **SOS / panic alert** | Big SOS button with confirmation and optional message. Works even if GPS fails. Emails linked parents + emergency contacts. The child can mark "I'm safe now"; parents can resolve it. |
| **Emergency contacts** | Child manages up to 10 contacts (name, email, phone, relation) who don't need an account. |
| **Share links** | Child creates a time-limited (15 min–7 days), optionally password-protected public link to their live location; view counter; revoke any time. |
| **Alerts centre** | Active / resolved / all, filter by type, auto-refresh. |
| **Profile** | Edit name, email and phone; change password; child can delete their location history. |
| **Admin dashboard** | Stats (users by role, links, location updates, alerts, zones), alerts-per-day chart, user search and filter, enable/disable, change role, delete a user with all their data. |

## Tech stack

- **Frontend:** React 19, Vite, React Router 7, React-Bootstrap / Bootstrap 5, Leaflet + React-Leaflet (OpenStreetMap), Axios, React-Toastify
- **Backend:** Node.js, Express 5, MongoDB + Mongoose, JWT, bcryptjs, Nodemailer

## Project structure

```
client/                     React app (Vite)
  src/
    components/             Navbar, MapView, ProtectedRoute, AlertItem, …
    context/                AuthProvider (login state)
    hooks/                  useLocationTracker (GPS upload), usePolling
    lib/                    api client, formatting helpers
    pages/                  Landing, Login, Register, Parent/Child dashboards, ChildDetail,
                            Alerts, Contacts, ShareLinks, PublicShare, Profile, AdminDashboard
server/                     Express API
  models/                   User, Link, Location, Alert, Geofence, TrustedContact, ShareToken
  routes/                   auth, user, links, location, alerts, geofences, contacts, share, admin
  middleware/               auth (JWT + roles), error handling
  utils/                    email, geofence maths, notifications, validation, access control
```

## Getting started

### Prerequisites

- Node.js 18+
- MongoDB, either local ([MongoDB Community Server](https://www.mongodb.com/try/download/community)) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Backend

```bash
cd server
npm install
cp .env.example .env      # then edit .env
npm run dev               # or: npm start
```

Key `.env` settings:

| Variable | Purpose |
|---|---|
| `MONGO_URI` | e.g. `mongodb://localhost:27017/ctracker` or your Atlas URI |
| `JWT_SECRET` | any long random string |
| `CLIENT_URL` | where the React app runs (CORS + share links), default `http://localhost:5173` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | admin account created on first start |
| `SMTP_USER` / `SMTP_PASS` | optional. A Gmail address + [App Password](https://myaccount.google.com/apppasswords). Without them, emails are printed in the server console. |

### 2. Frontend

```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

If the API is not on `http://localhost:5000/api`, create `client/.env` with `VITE_API_URL=...`.

## Demo walkthrough

1. Register a **Parent** account, then (in another browser or a private window) a **Child** account.
2. As the parent, enter the child's email under **Link a child**.
3. As the child, **Accept** the request on the dashboard and switch **Location sharing** on (allow location access).
4. The parent now sees the child on the family map. Open **Track** → **+ Add** a safe zone around the child.
5. Press **SOS** as the child. The parent's dashboard flashes an SOS banner and an email is sent.
6. Log in as the admin (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) to see the admin dashboard.

> Tip: to test safe-zone alerts without walking around, use Chrome DevTools → *More tools → Sensors* to fake the
> child's location, moving it outside the zone.

> Geolocation only works on `localhost` or over HTTPS. To use a real phone, deploy both apps over HTTPS
> or use a tunnel such as ngrok.

## API overview

All routes are under `/api` and need `Authorization: Bearer <token>`, except auth, health and the public share endpoint.

| Method & path | Description |
|---|---|
| `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | Authentication |
| `GET/PUT /user/me`, `PUT /user/me/password` | Profile |
| `GET /links`, `POST /links`, `PUT /links/:id/accept`, `DELETE /links/:id` | Parent-child links |
| `POST /location`, `GET /location/history`, `GET /location/latest/:userId`, `DELETE /location/history` | Location |
| `POST /alerts/panic`, `GET /alerts`, `PUT /alerts/:id/resolve` | SOS & alerts |
| `GET/POST /geofences`, `PUT/DELETE /geofences/:id` | Safe zones |
| `GET/POST /contacts`, `PUT/DELETE /contacts/:id` | Emergency contacts |
| `GET/POST /share`, `DELETE /share/:id`, `POST /share/public/:token` | Share links |
| `GET /admin/stats`, `GET /admin/users`, `PATCH/DELETE /admin/users/:id` | Admin |

## Security notes

- Passwords and share-link passwords are hashed with bcrypt; login errors don't reveal which emails exist.
- Every location/alert endpoint checks that the caller is the user, an accepted parent, or an admin.
- Disabled accounts are rejected on every request, not just at login.
- Secrets live in `server/.env`, which is git-ignored. Never commit it.
