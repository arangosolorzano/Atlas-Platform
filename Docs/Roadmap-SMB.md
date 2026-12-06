# Roadmap: Atlas CMMS for SMBs

## Decision

Atlas is built on top of the **working app** in this repository (space inspections), not on the enterprise stack described in the original vision (.NET 9 + GraphQL + Azure Service Bus/Redis + Flutter).

| | Original vision | Current direction |
|---|---|---|
| Market | Enterprise, Aged Care / Healthcare, "Microsoft-native" | Small and medium-sized businesses in any sector: offices, education, hospitality, retail, property, small plants |
| Stack | Next.js + .NET 9 + Postgres + Azure + Flutter | React + Vite (PWA) + Cloudflare Workers + SQL database |
| Infrastructure cost | High from day one | Near zero until there are paying customers |
| Team required | Several roles (.NET backend, frontend, mobile, DevOps) | 1–2 people |

The domains from the original vision (assets, work orders, preventive maintenance, inventory, procurement, contractors, compliance, analytics) **remain the product roadmap**. What changes is the order and the stack.

## Current state (v0)

- Space inspections with a configurable checklist (`shared/schema.js`)
- Automatic status (Pending / In Progress / Complete / Maintenance) and priority
- Dashboard, areas, search, maintenance list, CSV reports, JSON backup
- Single shared login; data stored in Google Sheets

**Known limitations:**
- Google Sheets is not a database for a SaaS: no customer isolation, and it has quotas.
- No roles or multiple users.
- A failed save still shows "Synced".
- No real offline copy.

## Phases

### Phase 1: SaaS foundation (required before selling)
1. Move from Google Sheets to a SQL database that supports multiple customers (Cloudflare D1 or Postgres/Supabase). Every record carries a `tenant_id`.
2. Company accounts, users and roles: **Admin**, **Technician**, **Requester**.
3. Fix the false "Synced" status and add an offline queue (IndexedDB) so work can be saved without a connection.

### Phase 2: Minimum sellable CMMS
4. **Work orders:** create, assign, statuses (Open → In Progress → On Hold → Closed), priority, due date, photos and comments. An inspection with failed checks creates a work order automatically.
5. **Request portal:** any employee can report a fault (simple form or a QR code per space).
6. **Asset register:** assets linked to a space, with category, make/model, serial number, purchase date, warranty, documents and work order history.
7. **Preventive maintenance:** calendar-based plans (every N days/weeks/months) that create work orders automatically, plus a calendar view.

> Once Phase 2 is done, Atlas competes as a CMMS for SMBs.

### Phase 3: Differentiation
8. Email/WhatsApp notifications (work order assigned, overdue, completed).
9. KPIs: open/overdue work orders, MTTR, % of preventive maintenance completed, cost per asset.
10. QR codes on assets and spaces to open their history from a phone.
11. Industry checklist templates (offices, hotels, schools, retail).

### Phase 4: Expansion (when customers ask for it)
12. Spare parts inventory (stock, consumption on work orders, minimum levels).
13. Contractors (external work orders, quotes, performance).
14. Procurement (requisitions, purchase orders).
15. Compliance (incidents, CAPA, risk register).

## Suggested business model

- Monthly price per technician/admin user; requesters are free.
- Free or trial plan limited by number of assets/spaces.
- Guided onboarding: import spaces and assets from Excel/CSV.
