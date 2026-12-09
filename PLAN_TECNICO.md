# Pídelo — Plan técnico

> **Estado:** borrador de arquitectura para retomar el proyecto. Las decisiones confirmadas por el dueño del producto aparecen como requisitos; las propuestas y preguntas siguen pendientes hasta acordarlas.
>
> **Actualizado:** 6 de diciembre de 2026

## 1. Visión del producto

Pídelo será un marketplace que reúne productos de distintos negocios. Los clientes podrán descubrir productos, agregarlos al carrito y pagar. Los negocios administrarán su catálogo, variantes y existencias desde un panel. Pídelo cobrará una comisión por las ventas.

### Alcance inicial confirmado

- Monorepo con **Turborepo** y **pnpm**.
- Dos aplicaciones **Next.js**:
  - `apps/web`: marketplace para clientes.
  - `apps/dashboard`: panel para los negocios y, si se decide, administración de la plataforma.
- PostgreSQL gestionado en **Neon**, con el acceso y el esquema centralizados en `packages/db`.
- Cobro prioritario del MVP: **efectivo contra entrega**. Enzona queda planificada para una etapa posterior; los límites de arquitectura permitirán incorporarla sin acoplarla al dominio de órdenes.
- **HeroUI** como primera opción de interfaz; si no ofrece el componente necesario, usar o crear un componente basado en **shadcn/ui**.
- Arquitectura **Clean Architecture**, aplicada como un monolito modular dentro del monorepo.
- Mercado inicial: **Cuba**, con importes en **CUP**.
- Para comprar, el cliente debe tener una cuenta.
- Pídelo se encargará de la entrega de los pedidos.
- El carrito podrá incluir productos de varios negocios.
- El inventario físico se centraliza inicialmente en un único almacén de Pídelo. Los negocios crean sus productos, pero no ajustan existencias directamente.
- Para agregar inventario, el negocio envía una solicitud de ingreso con productos/variantes y cantidades, y lleva los productos al almacén. El equipo de Pídelo verifica lo recibido y puede aprobarlo, ajustar la cantidad aceptada o rechazarlo; solo lo aceptado aumenta el stock vendible atribuido a ese negocio.
- Propietarios y empleados pueden operar el negocio, salvo gestionar usuarios o cambiar la configuración de la organización, acciones reservadas al propietario.
- Propietarios y empleados pueden crear y editar productos. El borrado de productos es lógico (soft delete): deja de venderse, pero conserva historial y referencias.
- Si un producto borrado aún tiene existencias, el negocio debe solicitar su retiro y recogerlas en el almacén. Pídelo verifica y registra la entrega física al negocio; hasta entonces, el stock permanece atribuido a este y no se vende.
- Propietarios y empleados pueden crear solicitudes para llevar mercancía al almacén. La recepción, decisión de qué inventario se agrega y preparación/entrega de pedidos de clientes las gestiona Pídelo.
- Propietarios y empleados pueden consultar las ventas y el estado de pedidos que incluyen productos de su negocio para conocer su desempeño. Solo ven las líneas y datos correspondientes a su negocio; Pídelo mantiene la gestión de preparación y entrega.
- En cada venta atribuida al negocio, el panel muestra el importe bruto, la comisión fija del 15%, el neto correspondiente y el estado de liquidación manual.
- Se cobra una sola tarifa de entrega por compra, calculada según el barrio de destino y un rango que corresponde a la suma del peso de los productos del carrito. No se incluye el peso de caja ni embalaje. Los rangos podrían ser similares a 0–1 kg, 1–3 kg y más de 3 kg, pero esos límites son solo un ejemplo y siguen pendientes. Las tarifas por barrio y rango son configurables y pueden cambiar con el tiempo; cada orden conserva el barrio, peso, rango y tarifa que se le aplicaron.
- Cobertura inicial de entregas: municipio de **Ciego de Ávila**, con zonas definidas por **barrios**.
- La operación de reparto empieza con el fundador y personas de confianza; debe permitir incorporar más repartidores conforme crezca el servicio.
- Seguimiento inicial básico por estados visibles al cliente (por ejemplo: preparando, en camino y entregado), actualizados por el repartidor o la operación; no se requiere mapa en vivo para el MVP.
- Registrar el motivo de cada entrega no completada. Problemas atribuibles al cliente (dirección incorrecta, cliente no responde o rechaza el pago en efectivo) generan una amonestación asociada a su próximo envío. Problemas operativos, de tiempo o transporte se registran como incidencia de entrega y el pedido se entrega lo antes posible.
- Para el MVP, la amonestación es solo un aviso: no genera recargo ni obliga al cliente a pagar por adelantado. Como evolución futura se podrá evaluar cobrar el valor del envío que resultó en vano cuando la causa sea atribuible al cliente.
- Los negocios completan un formulario describiendo su negocio y solicitan acceso; el fundador revisa y aprueba o rechaza cada solicitud manualmente. Un negocio no puede publicar ni vender mientras no esté aprobado.
- Un usuario puede pertenecer a varios negocios y tener un rol distinto en cada uno; los roles iniciales por negocio son **propietario** y **empleado**. El acceso se autoriza según la membresía y rol correspondientes al negocio activo.
- Método de pago del MVP: efectivo al recibir el pedido. Se acepta que puede generar entregas fallidas o innecesarias como decisión comercial para atender los hábitos actuales de los clientes. Enzona se integrará después del lanzamiento inicial.
- En pedidos en efectivo, el repartidor cobra al cliente al entregar y después rinde el dinero a contabilidad.
- Comisión inicial: **15% fija** sobre las ventas, con liquidación manual a los negocios por el departamento de contabilidad y su factura correspondiente.

## 2. Estado observado del repositorio

El repositorio ya cuenta con `apps/web`, `apps/dashboard` y paquetes `packages/db`, `packages/auth`, `packages/ui`, `packages/brand-assets` y configuraciones compartidas. La raíz incluye Turborepo y pnpm. Las aplicaciones usan Next.js 16 y React 19 según sus manifiestos actuales.

Hay trabajo local sin confirmar; este plan no modifica esos cambios. Antes de implementar la arquitectura se deberá revisar su estado y preservar el trabajo existente.

**Restricción de Enzona para una etapa posterior:** el dueño del proyecto informa que el acceso depende de la ubicación. Se intentó abrir `https://api.enzona.net/`, `https://api.enzona.net/store/` y `https://apisandbox.enzona.net/store/` desde la herramienta web; todos devolvieron “URL is not accessible via this tool”, sin un código que permita distinguir geobloqueo, autenticación u otra limitación. Cuando se implemente Enzona, la integración deberá basarse en documentación y ejemplos oficiales que comparta el dueño, y validarse desde un entorno con acceso permitido. No incluir credenciales en el repositorio ni en el plan. Esta limitación no bloquea el MVP basado en efectivo.

Puntos de alineación a resolver durante la reactivación:

- `apps/dashboard/package.json` todavía tiene el nombre `docs` y conserva un README de starter.
- `apps/web` conserva configuración y migraciones Drizzle locales, aunque `AGENTS.md` establece `packages/db` como fuente única para esquema y migraciones.
- `README.md` de la raíz describe el starter de Turborepo, no Pídelo.
- Existen tanto componentes HeroUI en `apps/web` como componentes compartidos basados en Radix/shadcn en `packages/ui`; conviene definir qué paquete consume cada app y cómo se mantiene esa prioridad.
- Hay esquemas y migraciones en `packages/db`; deben auditarse antes de diseñar cambios para evitar duplicar o perder datos.

## 3. Principios de arquitectura

### 3.1 Monolito modular y límites de dependencia

Se recomienda empezar con un backend modular compartido por las dos aplicaciones, sin dividirlo prematuramente en microservicios. Cada módulo de negocio encapsulará sus reglas y casos de uso.

Dirección de dependencias:

1. **Dominio:** entidades, value objects, reglas e interfaces de repositorio. No depende de Next.js, Drizzle, Neon ni componentes UI.
2. **Aplicación:** casos de uso, comandos/consultas, validación de entrada y puertos requeridos. Depende del dominio.
3. **Infraestructura:** adaptadores para Drizzle/Neon, servicios externos y, en una fase posterior, Enzona.
4. **Presentación:** páginas y componentes Next.js, Server Actions y Route Handlers. Convierte solicitudes HTTP/UI en llamadas a casos de uso; no contiene reglas centrales del negocio.

El código dependiente del servidor debe permanecer separado del código importable desde el navegador. Las Route Handlers y Server Actions validarán sesión, permisos, organización y datos de entrada en el servidor.

### 3.2 Estructura de paquetes propuesta

La estructura es una propuesta y puede ajustarse a los paquetes actuales antes de mover código:

```text
apps/
  web/                         # storefront, carrito y cuenta del cliente
  dashboard/                   # portal de negocios y administración operativa
packages/
  domain/                      # entidades, reglas y puertos de dominio
  application/                 # casos de uso y DTOs
  db/                          # schema Drizzle, migraciones y adaptadores de persistencia
  integrations/                # Enzona y adaptadores de servicios externos
  auth/                        # Better Auth, sesión y políticas de acceso
  ui/                          # componentes compartidos basados en Radix/shadcn
  design-system/               # opcional: tokens y wrappers comunes de HeroUI
```

No es obligatorio crear todos estos paquetes de inmediato. Mantener `domain` y `application` independientes de Next y Drizzle es el objetivo; los adaptadores se pueden agrupar inicialmente si conservan límites claros. El uso de HeroUI puede quedar directamente en `apps/web` y `apps/dashboard`; `packages/ui` servirá para las piezas shadcn/Radix y componentes compartidos.

### 3.3 Módulos de negocio iniciales

- **Identidad y organizaciones:** usuarios, negocios, membresías muchos-a-muchos con roles iniciales propietario/empleado, solicitudes de incorporación y estado de aprobación. El empleado no gestiona usuarios ni la configuración de la organización.
- **Catálogo:** productos, categorías, opciones, variantes/SKU, imágenes y estado de publicación.
- **Almacén y recepción:** almacén central inicial; propietarios y empleados pueden crear solicitudes de ingreso de inventario por negocio; el equipo de Pídelo recibe e inspecciona la mercancía y decide qué cantidades agregar, ajustar o rechazar.
- **Retiro de inventario:** propietarios y empleados solicitan retirar existencias; el negocio recoge los productos en el almacén y Pídelo verifica y registra las cantidades entregadas.
- **Inventario:** existencias por variante, negocio y almacén, con ajustes y movimientos auditables. Solo personal autorizado de Pídelo registra recepciones y ajustes físicos.
- **Carrito y checkout:** líneas de carrito, precios calculados en servidor, dirección y resumen de compra.
- **Órdenes:** orden del cliente, líneas, negocio propietario, importes y estados.
- **Cobros:** efectivo contra entrega en el MVP, con registro de cobro y rendición. Mantener el puerto de pagos preparado para añadir Enzona en una fase posterior.
- **Comisiones y liquidaciones:** tasa aplicable, importe bruto, comisión y neto atribuible por línea/orden; liquidaciones manuales con estado e historial.
- **Administración de negocios:** vistas y operaciones limitadas al negocio activo.
- **Administración de plataforma:** revisión y aprobación/rechazo de solicitudes de negocio, además de las funciones de catálogo, órdenes y comisiones que se confirmen.
- **Entregas y cobros en efectivo:** pedidos preparados desde el almacén central y entregados por Pídelo; registrar intentos y motivos. Los incidentes del cliente generan una amonestación para el siguiente envío; los operativos/de transporte se reprograman para entregar lo antes posible. El repartidor registra la cobranza al entregar y rinde el dinero a contabilidad. La operación debe permitir comenzar con pocos repartidores y añadir más conforme crezca el servicio, con seguimiento básico por estados y sin mapa en vivo en el MVP.
- **Tarifas de entrega:** configuración de tarifas por barrio y rango de peso con vigencia temporal; guardar el peso total calculado y la tarifa aplicada una sola vez en la orden principal.

## 4. Aplicaciones y responsabilidades

### `apps/web` — marketplace

- Catálogo público, navegación por categorías, búsqueda y detalle de producto.
- Carrito persistente según la estrategia que se decida.
- Checkout con cuenta obligatoria, resultado del pago e historial de pedidos del cliente.
- Páginas informativas y páginas del negocio, si aplican.
- Renderizado orientado a SEO para páginas públicas; el estado privado se obtiene en servidor con control de acceso.

### `apps/dashboard` — panel

- Inicio de sesión y selección/validación de organización activa.
- Creación y edición de productos, opciones y variantes por propietarios y empleados; el producto se elimina mediante soft delete y deja de estar disponible para nuevas compras.
- Solicitud de ingreso de productos al almacén y consulta de estado/cantidades aceptadas; el negocio no puede modificar el stock físico directamente.
- Solicitud de retiro de productos y consulta de su estado; el negocio recoge en el almacén las cantidades preparadas y no puede descontar por sí mismo las existencias.
- Consulta de existencias atribuidas a su negocio y de movimientos autorizados.
- Consulta de ventas y del estado de pedidos que incluyen productos del negocio, disponible para propietarios y empleados. En compras multi-negocio, cada negocio ve solo sus líneas y datos atribuibles; la preparación y entrega queda a cargo de Pídelo.
- Reportes de ventas y comisiones para propietarios y empleados; mostrar en CUP el bruto, comisión fija del 15%, neto atribuible y estado de liquidación manual.
- Área administrativa de Pídelo para revisar solicitudes de negocios y aprobarlas o rechazarlas.
- Recepción e inspección de inventario, gestión del almacén central y registro de cantidades aprobadas, ajustadas o rechazadas.
- Revisión de solicitudes de retiro, preparación de productos y registro de cantidades efectivamente recogidas por el negocio, junto con la persona que las recibe.
- Gestión de preparación y asignación de entregas.

Ambas apps pueden compartir casos de uso y adaptadores del servidor, pero cada endpoint debe comprobar que el usuario solo accede a datos de su organización o a funciones administrativas autorizadas. No confiar en `organizationId` enviado por el navegador.

## 5. Modelo de datos conceptual

El diseño final depende de las respuestas pendientes. Como punto de partida, revisar el esquema actual y mapear estas áreas:

- `User`, `Organization`/`Business` y `Membership` con relación muchos-a-muchos y rol asociado a cada membresía (`owner`/`employee`, con nombres visibles en español).
- `BusinessApplication` con información enviada, estado (pendiente/aprobada/rechazada), decisión, responsable y fechas de revisión.
- `Warehouse` (inicialmente un almacén central de Pídelo).
- `InventoryIntakeRequest` y líneas solicitadas por negocio/producto/variante/cantidad; registrar cantidades recibidas y aceptadas, diferencias, decisión, responsable y motivo de rechazo.
- `InventoryWithdrawalRequest` y líneas por producto/variante/cantidad; registrar aprobación, cantidades preparadas y recogidas, persona que recibe, responsable de Pídelo, fecha y diferencias.
- `Category`, `Product`, `ProductOption`, `ProductVariant` y `ProductImage`; cada variante incluye el peso del producto (sin embalaje) y su unidad, y `Product` incluye `deletedAt`/estado de borrado lógico.
- `DeliveryZone` para cada barrio del municipio de Ciego de Ávila y `DeliveryRate` por zona y rango de peso con estado y periodo de vigencia; la orden principal guarda una fotografía del barrio, peso total y tarifa aplicada.
- `Courier` y `DeliveryAssignment` para identificar repartidores y asignarles entregas; mantener el alcance inicial sencillo y permitir ampliar la red.
- `DeliveryStatusHistory` para guardar los cambios de estado visibles al cliente, quién los registró y cuándo; incluir estados diferenciados para intento fallido y entrega completada.
- `DeliveryAttempt`/`DeliveryIncident` para registrar fecha, repartidor, causa, notas, categoría (cliente u operación/transporte) y resolución; `CustomerWarning` para vincular la amonestación al siguiente envío del cliente.
- `InventoryItem` por almacén, negocio y variante; `InventoryMovement` para recepciones aprobadas, reservas, despacho, devoluciones e inventario dañado/ajustado.
- `InventoryReservation` por variante y cantidad reservada, asociada al pedido, con estado, vencimiento opcional y motivo de liberación.
- `Cart` y `CartItem`, si el carrito se persiste en base de datos.
- `Order`, `OrderItem`, `OrderStatusHistory`, dirección y datos de entrega.
- `CashCollection`/`CashHandover` para registrar quién cobró, pedido, importe, momento de entrega, rendición a contabilidad y conciliación; definir los campos finales con el flujo contable.
- `PaymentAttempt`/`Payment` y eventos de proveedor (`PaymentWebhookEvent`) para la futura integración de Enzona, con referencia externa, importe, moneda, estado, idempotencia y timestamps.
- `CommissionEntry` o campos de comisión inmutables ligados a las líneas de venta.
- `BusinessSettlement`/`BusinessSettlementLine` para asociar importes netos a liquidaciones manuales, con periodo, estado, fecha, responsable y referencia de factura/comprobante.

Reglas de persistencia propuestas:

- Los importes monetarios se guardan en unidades menores enteras (por ejemplo, centavos) junto a la moneda, sujeto a la moneda real del mercado.
- Para Cuba, definir explícitamente la precisión admitida por CUP antes de fijar el tipo de almacenamiento; el modelo debe conservar siempre el código de moneda.
- El pedido conserva una fotografía del nombre/SKU/precio/comisión vigentes al comprar; cambios posteriores al catálogo no reescriben el historial.
- El peso de cada variante debe estar disponible para calcular envío y no incluye caja ni embalaje. La orden principal conserva el barrio, la suma de pesos de producto, el rango aplicado y el importe de entrega cobrado; editar tarifas solo afecta pedidos futuros.
- Las operaciones que crean una orden, reservan inventario y crean el intento de pago deben definir límites transaccionales explícitos.
- Solo las cantidades aceptadas durante la recepción en el almacén se consideran vendibles. El stock debe permanecer atribuido al negocio que lo entregó.
- El soft delete oculta el producto y bloquea nuevas compras, pero conserva datos históricos y referencias de órdenes/inventario; no se ejecuta un borrado físico en cascada.
- Si un producto borrado tiene existencias, mantenerlas atribuidas al negocio y bloquear su venta hasta completar una solicitud de retiro. Descontar del almacén únicamente las cantidades que Pídelo verifica y entrega físicamente al representante del negocio que las recoge.
- Reservar existencias para todos los pedidos al crearlos. En el MVP con efectivo, mantener la reserva hasta despacho o cancelación; al despachar, registrar la salida física. Si falla la entrega, no devolver el stock a disponible hasta que regrese al almacén y se verifique su condición. Definir la reserva/expiración para pagos en línea cuando se integre Enzona.
- Los movimientos de inventario y pagos deben poder auditarse; evitar actualizar únicamente un contador sin registrar el motivo.
- Restricciones e índices deben considerar el aislamiento por negocio y unicidad de SKU/referencias externas.

## 6. Flujos críticos

### Publicar producto

1. Un propietario o empleado autenticado crea o edita productos dentro de su negocio.
2. El servidor valida rol, organización, datos y variantes. El negocio no escribe existencias.
3. El caso de uso persiste producto y variantes mediante `packages/db`.
4. El producto queda disponible para compra solo cuando Pídelo haya recibido y aprobado inventario para alguna de sus variantes.
5. Al eliminarlo, se marca como borrado lógico y deja de aparecer en el marketplace; se preservan pedidos e inventario históricos.
6. Si queda stock en el almacén, el negocio solicita su retiro y recoge los productos en el almacén. Pídelo registra la cantidad preparada, la cantidad recogida y quién la recibió; solo entonces disminuye el stock físico.

### Solicitar y recibir inventario

1. El negocio aprobado crea una solicitud de ingreso indicando productos/variantes y cantidades que llevará al almacén central.
2. El equipo de Pídelo revisa la solicitud y registra la recepción física, el estado de los productos y las cantidades realmente aceptadas.
3. Pídelo puede aceptar todo, aceptar una cantidad menor/ajustar la solicitud o rechazar líneas, dejando responsable y motivo registrados.
4. Solo la cantidad aceptada se suma al inventario vendible, vinculada al negocio y variante correspondientes.

### Compra y pago

1. El cliente debe iniciar sesión; el servidor obtiene su identidad de la sesión.
2. El servidor vuelve a leer productos, precios y disponibilidad; nunca acepta totales del cliente como confiables.
3. Para el carrito con varios negocios, crear una orden principal y registros de atribución/órdenes por negocio, relacionados con la misma compra y cobro. Como el stock sale de un almacén central, consolidar la entrega al cliente y cobrar una sola tarifa por compra.
4. Se crea una reserva de inventario para cada variante hasta el despacho o la cancelación.
5. El cliente confirma el pedido con pago en efectivo al recibirlo; la orden queda pendiente de cobro y pasa a preparación y entrega.
6. Al preparar/despachar desde el almacén, registrar la salida física y asociarla a la orden y al negocio al que se atribuye el stock. La reserva se libera si se cancela antes del despacho.
7. Calcular el peso de productos sumando el peso de cada variante por su cantidad, sin incluir caja ni embalaje; aplicar una sola vez a la orden principal la tarifa vigente para la combinación de barrio y rango. El repartidor o la operación actualiza estados básicos visibles al cliente y registra intentos no completados con su causa. Dirección incorrecta, falta de respuesta o rechazo del efectivo generan un aviso para el próximo envío; clima, problemas de transporte u otra incidencia operativa se registran aparte y se reprograman para entregar lo antes posible. El MVP no requiere mapa en vivo.
8. Al entregar, el repartidor registra el efectivo recibido y después rinde el dinero a contabilidad. Si la entrega falla, el producto regresa al almacén; tras verificar su estado, se reintegra al stock vendible o se registra como dañado/no vendible.

Estados sugeridos para diseñar y validar (incluyen el estado independiente de la cobranza en efectivo):

```text
Orden: confirmed → preparing → out_for_delivery → delivered → completed
                         ↘ delivery_incident → rescheduled → delivered
                         ↘ cancelled / delivery_failed
Cobro en efectivo: awaiting_collection → collected | collection_failed
```

Separar el estado de la orden del estado de cobranza. Los estados de pagos en línea se diseñarán al integrar Enzona.

### Comisión

Para el inicio, calcular en servidor una comisión fija del **15%** sobre la venta. Congelar la tasa y los importes en cada orden/línea para preservar el historial si la regla cambia más adelante. Registrar importe bruto, comisión y neto atribuible al negocio. La liquidación será manual por el departamento de contabilidad, acompañada de la factura correspondiente; definir cómo registrar en el panel los periodos, importes y estados de liquidación. No asumir que Enzona distribuye fondos automáticamente.

## 7. Seguridad y privacidad

- Usar Better Auth y las sesiones ya presentes, después de verificar su configuración y alcance real.
- Aplicar autorización en cada caso de uso/end-point, con roles explícitos de cliente, miembro del negocio y administrador de plataforma.
- Derivar la organización activa de una sesión validada y verificar membresía; evitar confiar en identificadores de tenant del cliente.
- Validar entradas con esquemas compartidos, limitar operaciones sensibles y registrar auditoría de inventario, pagos, órdenes y cambios administrativos.
- No guardar secretos de proveedores ni credenciales de Neon en el cliente. Configurar claves por entorno y rotación segura.
- Guardar solo los datos personales y de pago necesarios. No almacenar datos de tarjeta; el flujo depende de lo que Enzona permita y de su documentación contractual.
- Verificar firma/autenticidad de callbacks, prevenir repetición y no exponer referencias sensibles en logs.

## 8. UI y experiencia

- Antes de añadir componentes, revisar `packages/ui` y los componentes HeroUI existentes.
- En cada app, usar HeroUI cuando tenga el control requerido. Si falta, usar un componente shadcn/Radix compartido o crear uno siguiendo los estilos y accesibilidad existentes.
- Mantener consistentes tokens, tipografía, estados de foco, validación y responsive entre storefront y panel sin forzar el mismo patrón visual para ambos.
- Usar animaciones con moderación y respetar `prefers-reduced-motion`.
- Documentar las excepciones donde una pieza de UI no pueda cubrirse con HeroUI o `packages/ui`.

## 9. Calidad, despliegue y observabilidad

- Mantener generación y migraciones Drizzle centralizadas en `packages/db`; retirar duplicados de las apps solo después de comprobar qué contienen y consolidar cualquier migración única.
- Usar ramas de Neon para desarrollo/preview y una estrategia controlada para migraciones de producción, pendiente de definir.
- Separar variables por entorno para Neon, auth y almacenamiento de imágenes; agregar Enzona cuando se integre, sin compartir credenciales de producción en preview local.
- Registrar errores y eventos de negocio con IDs de correlación para checkout, pagos y órdenes, sin registrar secretos ni datos personales innecesarios.
- Añadir pruebas unitarias de reglas/casos de uso y pruebas de integración para persistencia y pagos simulados; acordar cobertura y CI antes de implementarlas.
- Alinear scripts y checks de raíz con los paquetes reales: el `AGENTS.md` pide Biome, mientras que `package.json` de raíz aún ejecuta Prettier en `format`.

## 10. Fases propuestas

### Fase 0 — Decisiones y auditoría

- Responder las preguntas de producto y operación de la sección 11.
- Revisar cambios locales y clasificar esquema, migraciones y funcionalidades ya implementadas.
- Confirmar los entornos, dominios, zonas/barrios iniciales, estrategia de imágenes y criterios operativos de entrega.
- Acordar criterios de aceptación del MVP.

### Fase 1 — Base del monorepo y límites

- Corregir nombres/manifiestos y documentación starter de las dos apps.
- Establecer convenciones de imports, paquetes servidor/cliente y límites Clean Architecture.
- Centralizar DB/migraciones de forma segura en `packages/db`.
- Definir sesión, tenant y matriz de permisos.

### Fase 2 — Negocios y catálogo

- Flujo de negocio/membresía y permisos.
- Categorías, productos, variantes, imágenes y publicación.
- Almacén central, solicitudes de ingreso, recepción/inspección y movimientos auditables.
- CRUD y validaciones del panel.

### Fase 3 — Marketplace y carrito

- Catálogo público, búsqueda/filtros y página de producto.
- Carrito y cálculo de precios del lado servidor.
- Datos de cliente y dirección según la decisión de checkout.

### Fase 4 — Órdenes, cobro en efectivo y comisión

- Creación de órdenes, reserva/salida de stock e historial de estados.
- Cobro en efectivo al entregar, rendición a contabilidad y conciliación.
- Cálculo y registro de comisión.
- Flujos de entrega fallida/incidencia, cancelación, devoluciones al almacén y conciliación.

### Fase 5 — Operación, endurecimiento y lanzamiento

- Verificación del flujo completo de inventario, compra, entrega y cobro en efectivo.
- Revisión de seguridad multi-tenant y de acceso administrativo.
- Métricas, alertas, copias de seguridad y procedimiento de migración/rollback.
- Despliegue gradual y soporte de pedidos/pagos.

### Fase posterior al MVP — Enzona

- Revisar documentación oficial y capacidades habilitadas para la cuenta.
- Implementar el adaptador de Enzona, callbacks/notificaciones idempotentes y confirmación del pago.
- Definir y validar en un entorno con acceso permitido la expiración del pago y la reserva de inventario.
- Probar los casos de pago confirmado, fallido, cancelado, tardío y reembolso si está soportado.

El orden puede cambiar según las decisiones operativas pendientes. El MVP contempla catálogo, almacén central, pedidos de clientes, cobro en efectivo contra entrega y reparto gestionado por Pídelo.

## 11. Preguntas para completar el plan

Las siguientes decisiones siguen pendientes; podemos cerrarlas por bloques.

1. **Tarifas de entrega:** Definir los límites finales de cada rango de peso, el precio por barrio/rango y la fecha de vigencia de cada tarifa. Los ejemplos de rangos del plan son ilustrativos, no decisiones tomadas.
2. **Administración:** ¿Qué otras operaciones de plataforma, además de aprobación de negocios, almacén, entregas y liquidaciones, necesitas en el panel inicial?
3. **Imágenes y despliegue:** ¿Qué servicio se usará para imágenes (ya aparece Cloudinary en dependencias) y dónde planeas desplegar las apps?

### Pendientes para la fase posterior al MVP

- Al implementar Enzona, compartir documentación oficial y ejemplos sin secretos; confirmar modalidades habilitadas y probar desde un entorno con acceso permitido.
- Definir el plazo de expiración del pago en línea y su relación con la reserva de inventario.

La posible amonestación monetaria equivalente al costo del envío fallido queda fuera del MVP. Antes de incorporarla, habrá que definir cuándo aplica, cómo se informa y cómo se cobra.

## 12. Criterios de aceptación del MVP — propuesta pendiente

- Propietarios y empleados autorizados pueden crear y editar productos y variantes; solo Pídelo registra inventario recibido en el almacén central.
- Si un producto con existencias se borra lógicamente, el negocio puede solicitar su retiro y recogerlo en el almacén; solo Pídelo descuenta las cantidades verificadas y entregadas.
- Un negocio puede solicitar ingresos de stock; Pídelo puede aceptar, ajustar o rechazar cantidades y solo lo aceptado queda vendible a nombre de ese negocio.
- Un cliente registrado puede encontrar productos de varios negocios, añadir variantes al mismo carrito y confirmar el pedido con efectivo al recibirlo, en CUP. Se aplica una sola tarifa de entrega a la compra, según el barrio y el peso total.
- El panel del negocio muestra por venta el bruto, la comisión aplicada y el neto atribuible, además del estado de liquidación; cada negocio ve únicamente sus propios importes.
- El servidor calcula importes, verifica stock y registra la cobranza en efectivo de forma auditable.
- Una orden con efectivo no se marca como pagada hasta que una persona autorizada confirma la cobranza; los intentos fallidos quedan registrados.
- Cada intento de entrega no completado registra su causa; incidencias del cliente generan una amonestación para su próximo envío y problemas operativos se reprograman sin esa amonestación.
- Una compra multi-negocio genera órdenes de cumplimiento por negocio, una relación clara con el pago del cliente y registros auditables de la comisión fija del 15%.
- El panel permite consultar importes pendientes de liquidación manual y su estado contable.
- Los usuarios de un negocio acceden solo a sus productos, inventario atribuido y líneas de venta/pedido; pueden solicitar ingresos, pero no alterar el stock físico ni gestionar el cumplimiento de pedidos de clientes. Empleados no pueden administrar usuarios ni cambiar la configuración de la organización.
- El borrado de productos es lógico; los registros históricos y referencias de ventas e inventario permanecen intactos.
- Propietarios y empleados pueden consultar métricas de ventas y el estado de sus líneas de pedido, sin acceso a líneas ni datos privados de otros negocios incluidos en una compra multi-negocio.
- Los estados de preparación, entrega, incidencia, cancelación y cobranza en efectivo se reflejan de manera consistente.
- Las migraciones de base de datos tienen una única fuente y pueden aplicarse de forma reproducible.

Los criterios anteriores deben ajustarse al modelo de entrega, carrito y liquidación que se acuerde.
