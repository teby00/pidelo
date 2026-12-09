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
| Abrir Drizzle Studio      | `pnpm db:studio`          |

## Variables de entorno

Crea un `.env` en la raíz con:

```bash
DATABASE_URL=postgresql://...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

Las credenciales de Neon, auth y Cloudinary no deben exponerse al cliente ni compartirse en el repositorio.

## Principios

- Clean Architecture como monolito modular: `domain` ← `application` ← infraestructura/presentación.
- La organización activa y el rol del usuario se validan siempre en servidor contra la membresía real.
- Toda configuración de base de datos y migraciones vive en `packages/db`; no hay configuración Drizzle en las apps.
- Los importes monetarios se guardan en centavos enteros y los pesos en gramos enteros.
- El borrado de productos es lógico; el inventario solo lo registra Pídelo desde el almacén central.
