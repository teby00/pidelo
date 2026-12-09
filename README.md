# Pídelo

Marketplace y panel de negocios de Pídelo. Monorepo gestionado con **Turborepo**, **pnpm** y PostgreSQL (Neon) mediante Drizzle ORM.

## Estructura

### Aplicaciones

- `apps/web` — marketplace para clientes (puerto `3000`).
- `apps/dashboard` — panel de negocios y operación de Pídelo (puerto `3001`).

### Paquetes

- `packages/domain` — entidades, value objects y reglas de negocio puras (sin Next.js ni Drizzle).
- `packages/application` — casos de uso, autorización por rol y puertos de repositorio.
- `packages/db` — esquema Drizzle, migraciones, conexión y adaptadores de persistencia.
- `packages/auth` — Better Auth, sesión personalizada, membresías y permisos.
- `packages/ui` — componentes compartidos basados en Radix/shadcn.
- `packages/brand-assets`, `packages/tailwind-config`, `packages/typescript-config`, `packages/biome-config`.

## Requisitos

- Node.js 20+
- pnpm 10
- Una base PostgreSQL (Neon) accesible mediante `DATABASE_URL`

## Comandos

Desde la raíz:

| Acción                    | Comando                   |
| :------------------------ | :------------------------ |
| Desarrollo                | `pnpm dev`                |
| Compilar                  | `pnpm build`              |
| Formatear con Biome       | `pnpm format`             |
| Analizar con Biome        | `pnpm lint`               |
| Verificar tipos           | `pnpm check-types`        |
| Generar migración         | `pnpm db:generate`        |
| Aplicar migraciones       | `pnpm db:migrate`         |
| Sembrar datos base        | `pnpm db:seed`            |
| Abrir Drizzle Studio      | `pnpm db:studio`          |

## Variables de entorno

Crea un `.env` en la raíz con:

```bash
DATABASE_URL=postgresql://...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
# Correos del equipo de Pídelo separados por coma. Quienes estén en esta
# lista ven la sección /admin del panel para aprobar negocios y gestionar
# ingresos/retiros del almacén. Alternativamente, asigna rol ADMIN al usuario.
PLATFORM_ADMIN_EMAILS=admin@pidelo.app
```

Después de migrar, ejecuta `pnpm db:seed` para crear el almacén central, las categorías base del catálogo y una zona de entrega con tramos de peso ilustrativos. Ajusta las tarifas reales en **Operación → Entregas** antes de recibir pedidos.

Las credenciales de Neon, auth y Cloudinary no deben exponerse al cliente ni compartirse en el repositorio.

### Flujo de compra (Fase 4)

- El cliente arma su carrito en `apps/web`; el servidor recalcula precios, peso y stock.
- Al confirmar en `/checkout` se crea la orden, se reserva inventario de cada negocio y se congela la comisión del 15% por línea.
- Cada compra multi-negocio produce una sola orden con líneas atribuidas a cada negocio; cada panel ve únicamente sus líneas, bruto, comisión y neto.
- El equipo de Pídelo gestiona el cumplimiento en **Operación → Pedidos** (preparación, reparto, entrega, incidencias), registra el cobro en efectivo y su rendición a contabilidad.
- Las liquidaciones a negocios se crean en **Operación → Liquidaciones** a partir de ventas entregadas y cobradas, y cada negocio las consulta en su panel.

## Principios

- Clean Architecture como monolito modular: `domain` ← `application` ← infraestructura/presentación.
- La organización activa y el rol del usuario se validan siempre en servidor contra la membresía real.
- Toda configuración de base de datos y migraciones vive en `packages/db`; no hay configuración Drizzle en las apps.
- Los importes monetarios se guardan en centavos enteros y los pesos en gramos enteros.
- El borrado de productos es lógico; el inventario solo lo registra Pídelo desde el almacén central.
