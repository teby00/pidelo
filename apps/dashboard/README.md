# Pídelo — Panel

Panel de negocios y operación de Pídelo. Vive en `apps/dashboard` y se ejecuta en el puerto `3001`.

## Rutas

- `/[organizationId]` — inicio del negocio activo.
- `/[organizationId]/products` — catálogo del negocio (crear, editar, eliminar lógicamente).
- `/[organizationId]/inventory` — existencias atribuidas al negocio en el almacén central.
- `/[organizationId]/intake-requests` — solicitudes de ingreso de mercancía al almacén.
- `/[organizationId]/withdrawal-requests` — solicitudes de retiro de mercancía del almacén.

## Reglas clave

- La membresía y el rol (`owner`/`employee`) se validan en servidor; el `organizationId` de la URL nunca se toma como confiable por sí solo.
- Empleados no pueden gestionar usuarios ni la configuración de la organización.
- El negocio no modifica el stock físico: crea solicitudes y Pídelo registra la recepción, el ajuste o el retiro.
- Los importes se muestran en CUP y se almacenan en centavos.

## Comandos

```bash
pnpm --filter dashboard dev     # http://localhost:3001
pnpm --filter dashboard build
pnpm --filter dashboard lint
```
