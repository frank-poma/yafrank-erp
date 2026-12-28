# YAFRANK
Aplicación interna para una cevichería de Lima. Interfaz en React y Vinext con API de servidor y persistencia en D1.

## Puesta en marcha
El sitio se crea privado. El primer usuario autenticado inicializa la configuración como propietario. Abre el sitio con tu cuenta antes de dar acceso a más personas. Asigna los correos y roles en Equipo antes de compartir el acceso desde Sites. El selector de vistas del administrador sirve para pruebas y no sustituye una sesión individual.

El modo de prueba carga datos ficticios. Ajusta carta y precios antes de activar la operación real en Caja. El cambio es definitivo. Las operaciones reales se archivan por fecha de apertura en Lima, una jornada por día. El cierre exige completar y cobrar todos los pedidos activos. Las devoluciones se registran solo después de hacerlas por separado. La impresión es una cuenta de consumo interna. El saldo operativo no reemplaza un estado de resultados contable.

## Componentes
- app/Staff.jsx y app/globals.css contienen la interfaz del equipo, disponible en /equipo. La portada pública usa app/page.jsx, app/mar.css y app/catalog.js. Los pedidos de esta portada se coordinan por WhatsApp y no escriben en la caja.
- app/model.js implementa el cálculo por método de pago y los datos de ejemplo. Los importes se guardan en céntimos y el inventario en milésimas.
- app/logic.js valida roles y transiciones. Se prueba con node tests/jornada.mjs.
- app/api/erp/route.js obtiene identidad, controla acceso y aplica escritura optimista por versión. El registro de configuración contiene las jornadas resumidas. Cada día tiene su propio registro de pedidos, movimientos y trazabilidad. La interfaz consulta cambios cada 5 segundos.
- db/schema.ts y drizzle/ contienen esquema y migración. El desarrollo local usa una base separada. Instala las dependencias con npm ci, compila con npm run build, aplica la migración local con Wrangler y ejecuta npm run dev.
- La carta y las imágenes iniciales son ilustrativas. La foto real de los productos y sus precios todavía se deben confirmar.

Antes del uso operativo, prueba los accesos con cuentas independientes y verifica la conexión, los dispositivos, las impresoras y los respaldos. No se incluyen facturación SUNAT, conciliación bancaria automática ni descuento de insumos por receta.
