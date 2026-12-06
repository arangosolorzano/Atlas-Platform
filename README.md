# Atlas Platform

Atlas es una plataforma CMMS (gestión de mantenimiento) **para pequeñas y medianas empresas** de cualquier sector: oficinas, educación, hotelería, comercio, propiedades comerciales y plantas pequeñas.

Centraliza inspecciones, mantenimiento, activos y reportes en una app web móvil que se instala como aplicación (PWA).

## Visión

Ser el CMMS más simple y accesible para pymes: rápido de implementar, barato de operar y fácil de usar desde el celular.

## Misión

Simplificar el mantenimiento y la operación de instalaciones conectando personas, espacios, activos y decisiones.

## Estado actual: v0 (funcionando)

- **Inspecciones por espacio:** tipo de espacio y chequeos configurables (puertas, paredes, pisos, ventanas, iluminación, climatización, plomería, mobiliario, seguridad, limpieza), cada uno *Pass / Maintenance / N/A*.
- **Estado automático** por espacio (*Pending, In Progress, Complete, Maintenance*) y prioridad (*Low → Urgent*).
- **Dashboard**, vista por **áreas** (cuadrícula o plano), **búsqueda**, lista de **mantenimiento**, **reportes CSV** y **respaldo JSON**.
- **Login** con sesión de 30 minutos.

## Roadmap

El plan completo está en [Docs/Roadmap-SMB.md](Docs/Roadmap-SMB.md).

| Fase | Contenido |
|---|---|
| 1. Base SaaS | Base de datos SQL con soporte para varios clientes, usuarios y roles, modo offline |
| 2. CMMS mínimo vendible | Órdenes de trabajo, portal de solicitudes, registro de activos, mantenimiento preventivo |
| 3. Diferenciación | Notificaciones, KPIs (MTTR, % preventivo), QR, plantillas por industria |
| 4. Expansión | Inventario, contratistas, compras, cumplimiento |

> Los documentos en `Docs/Level*.md` son el esqueleto de la visión enterprise original (.NET/Azure/Flutter). Se conservan como referencia de dominios; el stack vigente es el de abajo.

## Estructura del repositorio

```text
src/          App web (React + Vite)
shared/       Esquema común frontend/API
worker/       API (Cloudflare Worker)
public/       Íconos, manifest, service worker
Docs/         Roadmap y documentos de producto
Architecture/ Database/ Financials/ Product/ Roadmaps/ Wireframes/
```

## 🏗️ Arquitectura

```
App (React 18 + Vite, Cloudflare Pages)
  ↓↑  fetch + Bearer token
Cloudflare Worker (worker/)  ── service account ──►  Google Sheets
```

| Ruta | Contenido |
|---|---|
| `shared/schema.js` | **Esquema único**: campos, chequeos, columnas de la hoja y cálculo de estado. Lo usan el frontend y el Worker. |
| `src/data/rooms.js` | Áreas y espacios del sitio (datos de ejemplo). |
| `src/config.js` | Nombre de la app, organización y URL del API (desde `.env`). |
| `src/main.jsx` | Interfaz. |
| `src/auth.js`, `src/sheets-api.js` | Login y llamadas al Worker. |
| `worker/index.js` | API: login, `getRooms`, `saveRoom`, `saveRooms`. |

## 🧩 Adaptar a tu caso

1. **Chequeos y opciones:** edita `SPACE_TYPES`, `CHECK_FIELDS` y `PRIORITY_OPTIONS` en `shared/schema.js`. Las columnas de la hoja se generan desde ahí.
2. **Áreas y espacios:** edita `AREAS` en `src/data/rooms.js`.
3. **Planos (opcional):** coloca la imagen en `public/floorplans/` y agrega al área `map: '/floorplans/x.png'` y `coords: { A101: { x: 40, y: 20 } }` (porcentajes sobre la imagen).
4. **Marca:** `VITE_APP_NAME` y `VITE_ORG_NAME` en `.env`.

> Si cambias las columnas del esquema, usa una pestaña nueva/vacía de la hoja o restaura un respaldo (Settings → Import backup), que reescribe la pestaña completa.

## 🚀 Puesta en marcha

### 1. Google Sheets
- Crea una hoja de cálculo y una *service account* en Google Cloud con la API de Sheets habilitada.
- Comparte la hoja con el email de la service account (permiso de editor).

### 2. Worker (API)
```bash
cd worker
# en wrangler.toml: SPREADSHEET_ID = "<id de la hoja>" y SHEET_NAME
npx wrangler secret put GOOGLE_CLIENT_EMAIL
npx wrangler secret put GOOGLE_PRIVATE_KEY
npx wrangler secret put APP_USERNAME
npx wrangler secret put APP_PASSWORD
npx wrangler secret put AUTH_SECRET      # cadena aleatoria larga
npx wrangler deploy
```

### 3. Frontend
```bash
npm install
cp .env.example .env      # pon VITE_API_BASE = URL del Worker
npm run dev               # desarrollo en http://localhost:5173
npm run deploy:cloudflare # build + deploy a Cloudflare Pages
```
Si despliegas desde GitHub con Cloudflare Pages, define `VITE_API_BASE` (y opcionalmente `VITE_APP_NAME`, `VITE_ORG_NAME`) en las variables de entorno del proyecto de Pages.

## 📊 Estructura de un registro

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

## 📱 Uso en móvil

Abre la app en el navegador del teléfono y usa "Agregar a pantalla de inicio" para instalarla como app.
