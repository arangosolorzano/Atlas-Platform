# Atlas Platform

Atlas is a CMMS (maintenance management) platform **for small and medium-sized businesses** in any sector: offices, education, hospitality, retail, commercial property and small plants.

It brings inspections, maintenance, assets and reporting together in a mobile web app that installs like a native app (PWA).

## Vision

To be the simplest, most accessible CMMS for SMBs: quick to roll out, cheap to run and easy to use from a phone.

## Mission

Simplify maintenance and facility operations by connecting people, spaces, assets and decisions.

## Current state: v0 (working)

- **Space inspections:** space type and configurable checks (doors, walls, flooring, windows, lighting, HVAC, plumbing, furniture, safety equipment, cleanliness), each *Pass / Maintenance / N/A*.
- **Automatic status** per space (*Pending, In Progress, Complete, Maintenance*) and priority (*Low → Urgent*).
- **Dashboard**, **areas** view (grid or floor plan), **search**, **maintenance** list, **CSV reports** and **JSON backup**.
- **Sign-in** with a 30-minute sliding session.

## Roadmap

The full plan is in [Docs/Roadmap-SMB.md](Docs/Roadmap-SMB.md).

| Phase | Scope |
|---|---|
| 1. SaaS foundation | SQL database with multi-customer support, users and roles, offline mode |
| 2. Minimum sellable CMMS | Work orders, request portal, asset register, preventive maintenance |
| 3. Differentiation | Notifications, KPIs (MTTR, % preventive), QR codes, industry templates |
| 4. Expansion | Inventory, contractors, procurement, compliance |

> The `Docs/Level*.md` files are the outline of the original enterprise vision (.NET/Azure/Flutter). They are kept as a reference for the product domains; the current stack is described below.

## Repository structure

```text
src/          Web app (React + Vite)
shared/       Schema shared by the frontend and the API
worker/       API (Cloudflare Worker)
public/       Icons, manifest, service worker
Docs/         Roadmap and product documents
Architecture/ Database/ Financials/ Product/ Roadmaps/ Wireframes/
```

## 🏗️ Architecture

```
App (React 18 + Vite, Cloudflare Pages)
  ↓↑  fetch + Bearer token
Cloudflare Worker (worker/)  ── service account ──►  Google Sheets
```

| Path | Contents |
|---|---|
| `shared/schema.js` | **Single schema**: fields, checks, sheet columns and status logic. Used by both the frontend and the Worker. |
| `src/data/rooms.js` | Site areas and spaces (sample data). |
| `src/config.js` | App name, organisation name and API URL (from `.env`). |
| `src/main.jsx` | User interface. |
| `src/auth.js`, `src/sheets-api.js` | Sign-in and calls to the Worker. |
| `worker/index.js` | API: login, `getRooms`, `saveRoom`, `saveRooms`. |

## 🧩 Customising

1. **Checks and options:** edit `SPACE_TYPES`, `CHECK_FIELDS` and `PRIORITY_OPTIONS` in `shared/schema.js`. The sheet columns are generated from there.
2. **Areas and spaces:** edit `AREAS` in `src/data/rooms.js`.
3. **Floor plans (optional):** put the image in `public/floorplans/` and add `map: '/floorplans/x.png'` and `coords: { A101: { x: 40, y: 20 } }` (percentages of the image) to the area.
4. **Branding:** `VITE_APP_NAME` and `VITE_ORG_NAME` in `.env`.

> If you change the schema columns, use a new/empty sheet tab or restore a backup (Settings → Import backup), which rewrites the whole tab.

## 🚀 Getting started

### 1. Google Sheets
- Create a spreadsheet and a Google Cloud *service account* with the Sheets API enabled.
- Share the spreadsheet with the service account's email (editor access).

### 2. Worker (API)
```bash
cd worker
# in wrangler.toml: SPREADSHEET_ID = "<spreadsheet id>" and SHEET_NAME
npx wrangler secret put GOOGLE_CLIENT_EMAIL
npx wrangler secret put GOOGLE_PRIVATE_KEY
npx wrangler secret put APP_USERNAME
npx wrangler secret put APP_PASSWORD
npx wrangler secret put AUTH_SECRET      # long random string
npx wrangler deploy
```

### 3. Frontend
```bash
npm install
cp .env.example .env      # set VITE_API_BASE to the Worker URL
npm run dev               # development at http://localhost:5173
npm run deploy:cloudflare # build + deploy to Cloudflare Pages
```
If you deploy from GitHub with Cloudflare Pages, set `VITE_API_BASE` (and optionally `VITE_APP_NAME`, `VITE_ORG_NAME`) in the Pages project's environment variables.

## 📊 Record structure

```json
{
  "id": "Building A · Level 1-A101",
  "area": "Building A · Level 1",
  "room": "A101",
  "spaceType": "Office",
  "doors": "Pass", "walls": "Pass", "floor": "Pass", "windows": "Pass",
  "lighting": "Maintenance", "hvac": "Pass", "plumbing": "N/A",
  "furniture": "Pass", "safety": "Pass", "cleanliness": "Pass",
  "assets": "Projector, 2 monitors",
  "status": "Maintenance",
  "priority": "Medium",
  "notes": "Fluorescent tube flickering",
  "inspector": "Name",
  "inspectionDate": "2026-12-06",
  "updatedAt": "2026-12-06T12:30:00.000Z",
  "photoUrl": ""
}
```

## 📱 Mobile

Open the app in your phone's browser and use "Add to Home Screen" to install it as an app.
