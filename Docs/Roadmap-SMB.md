# Roadmap: Atlas CMMS para pymes

## Decisión

Atlas se construye sobre la **app que ya funciona** (inspección de espacios, en este repo) y no sobre el stack enterprise descrito en la visión original (.NET 9 + GraphQL + Azure Service Bus/Redis + Flutter).

| | Visión original | Dirección actual |
|---|---|---|
| Mercado | Enterprise, Aged Care / Healthcare, "Microsoft-native" | Pymes de cualquier sector: oficinas, educación, hotelería, comercio, propiedades, plantas pequeñas |
| Stack | Next.js + .NET 9 + Postgres + Azure + Flutter | React + Vite (PWA) + Cloudflare Workers + base de datos SQL |
| Costo de infraestructura | Alto desde el día 1 | Casi cero hasta tener clientes |
| Equipo necesario | Varios perfiles (backend .NET, frontend, móvil, DevOps) | 1–2 personas |

Los dominios de la visión original (activos, OT, preventivo, inventario, compras, contratistas, cumplimiento, analítica) **se mantienen como roadmap de producto**. Lo que cambia es el orden y el stack.

## Estado actual (v0)

- Inspecciones por espacio con lista de chequeos configurable (`shared/schema.js`)
- Estados automáticos (Pending / In Progress / Complete / Maintenance) y prioridad
- Dashboard, áreas, búsqueda, lista de mantenimiento, reportes CSV, respaldo JSON
- Login con un usuario compartido; datos en Google Sheets

**Limitaciones conocidas:**
- Google Sheets no sirve como base de datos de un SaaS: no aísla clientes y tiene cuotas.
- No hay roles ni varios usuarios.
- Si un guardado falla, la app igual muestra "Synced".
- No hay copia offline real.

## Fases

### Fase 1: Base SaaS (prerrequisito para vender)
1. Pasar de Google Sheets a una base SQL con soporte para varios clientes (Cloudflare D1 o Postgres/Supabase). Cada registro lleva `tenant_id`.
2. Cuentas de empresa, usuarios y roles: **Admin**, **Técnico**, **Solicitante**.
3. Corregir el falso "Synced" y agregar cola offline (IndexedDB) para guardar sin conexión.

### Fase 2: CMMS mínimo vendible
4. **Órdenes de trabajo:** crear, asignar, estados (Abierta → En curso → En espera → Cerrada), prioridad, fecha límite, fotos y comentarios. Una inspección con fallas genera una OT automáticamente.
5. **Portal de solicitudes:** cualquier empleado reporta una falla (formulario simple o QR por espacio).
6. **Registro de activos:** activo ligado a un espacio, con categoría, marca/modelo, n.º de serie, fecha de compra, garantía, documentos e historial de OT.
7. **Mantenimiento preventivo:** planes por calendario (cada N días/semanas/meses) que generan OT solas, más una vista de calendario.

> Con la Fase 2 terminada, Atlas compite como CMMS para pymes.

### Fase 3: Diferenciación
8. Notificaciones por email/WhatsApp (OT asignada, vencida, completada).
9. KPIs: OT abiertas/vencidas, MTTR, % de preventivo cumplido, costo por activo.
10. Códigos QR en activos y espacios para abrir su historial desde el móvil.
11. Plantillas de chequeo por industria (oficinas, hotel, colegio, retail).

### Fase 4: Expansión (cuando los clientes lo pidan)
12. Inventario de repuestos (stock, consumo en OT, mínimos).
13. Contratistas (OT externas, cotizaciones, desempeño).
14. Compras (requisiciones, órdenes de compra).
15. Cumplimiento (incidentes, CAPA, registro de riesgos).

## Modelo comercial sugerido

- Precio por usuario técnico/admin al mes; los solicitantes son gratis.
- Plan gratuito o de prueba con límite de activos/espacios.
- Onboarding guiado: importar espacios y activos desde Excel/CSV.
