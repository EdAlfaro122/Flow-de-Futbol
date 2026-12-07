# Flow de Fútbol

Tienda de camisas de fútbol por encargo, desarrollada con React y Vite y publicada en Firebase Hosting.

[Ver la tienda en vivo](https://flowdefutbol.com/) · [Explorar el catálogo](https://flowdefutbol.com/catalogo) · [Ver una ficha de producto](https://flowdefutbol.com/producto/argentina-local-messi)

## Qué incluye

- Catálogo con filtros, galerías de fotos y selección de talla, dorsal y manga según el modelo.
- Carrito y checkout con cálculo de la inicial en USDT o bolívares a tasa BCV.
- Cuenta del cliente con verificación de correo, historial de pedidos y consulta de estados.
- Panel de gestión para revisar comprobantes, registrar pagos y actualizar el estado de los encargos.

El código y las imágenes están en este repositorio. El catálogo en vivo, las cuentas y los pedidos se gestionan en Firebase. Puedes recorrer la tienda y sus fichas desde los enlaces de arriba.

## Ejecutar el proyecto

Con Node.js 22.12 o posterior, copia `.env.example` a `.env.local` y completa la configuración pública de una app web en tu propio proyecto de Firebase. Para cargar el catálogo local, habilita Firestore y añade productos de prueba en `productos` siguiendo la configuración descrita más abajo. Ejecuta:

```sh
npm ci
npm ci --prefix functions
npm run dev
```

El frontend usa `VITE_BASE_PATH=/` para un dominio raíz o Firebase Hosting. El valor predeterminado sin configuración conserva la ruta del proyecto en GitHub Pages. Firebase Hosting incluye la regla para abrir rutas como `/mi-cuenta` directamente.

## Lanzamiento con Spark

El checkout Spark guarda el pedido y su comprobante juntos en Firestore. Requiere una cuenta con correo verificado. Los comprobantes se comprimen en el navegador y se guardan aparte del resumen del pedido. Solo el cliente propietario y la tienda pueden descargarlos.

En `configuracionPublica/pagos`, configura los mapas `VES` y `USDT`. Cada mapa tiene `activo` (booleano) e `instrucciones` (texto con los datos de cobro). `VES` también tiene `tasaBsPorUsd` (número). Para actualizar la tasa, consulta el dólar BCV vigente y guarda el valor exacto en `tasaBsPorUsd`. El pedido conserva la tasa aplicada. La configuración anterior en `configuracion/pagos` se usa para el flujo con Cloud Functions.

Desde Gestión, verifica que las cantidades y el importe correspondan al encargo, coteja la captura con la operación recibida y confirma la inicial. Puedes registrar el saldo completo cuando la tienda lo reciba y actualizar el estado del pedido. El correo automático requiere un servicio de envío con credenciales de servidor y todavía no está conectado.

Antes de publicar, prueba las reglas con dos clientes y un administrador. Comprueba que ningún cliente pueda ver pedidos o comprobantes de otra cuenta, registrar un pedido sin comprobante o marcar un pago como recibido. Revisa las reglas de las colecciones existentes antes de desplegar y verifica el envío de ambas confirmaciones con el servicio elegido.

## Configurar Firebase

1. Selecciona el proyecto donde ya vive el catálogo y registra la app web. Activa Authentication con correo y contraseña, y verifica los dominios autorizados y las plantillas de verificación y recuperación. Usa un proyecto de pruebas separado antes de tocar producción.
2. Crea Firestore si hace falta. Confirma que `productos/{id}` tiene imágenes con rutas de `public`, precios numéricos en USD, tallas, dorsales opcionales y el campo `stock` como límite de unidades por encargo. El backend valida y copia los datos del catálogo al crear cada pedido. El almacén `ordenes` anterior carece de UID de cliente. Cualquier traslado de esos registros requiere asociarlos manualmente a cuentas verificadas.
3. Antes de desplegar reglas en una base compartida, revisa las colecciones existentes e incorpora sus reglas si otros procesos las usan. Las reglas de este repositorio solo exponen el catálogo y permiten a cada cliente leer sus datos. Los saldos y estados se modifican por Functions.
4. Da acceso de gestión a la cuenta verificada de la tienda mediante el *custom claim* de Firebase Auth `admin: true`. Establécelo con Admin SDK desde un entorno autorizado, conservando los claims existentes. La cuenta deberá volver a iniciar sesión. En `Mi cuenta` aparecerá el acceso a gestión.
5. En Firestore, crea `configuracion/pagos`. Cada método puede activarse por separado. El campo `instrucciones` contiene únicamente datos que debe ver el cliente. Mantén los métodos desactivados hasta verificar los datos de cobro del comercio.
   - `VES`, mapa con `activo` (booleano), `tasaBsPorUsd` (número) e `instrucciones` (texto).
   - `USDT`, mapa con `activo` (booleano) e `instrucciones` (texto).
6. Configura el plan requerido para desplegar Functions y establece alertas de presupuesto. Con Firebase CLI autenticada, compila y despliega en el proyecto elegido:

```sh
npm run build
firebase deploy --project ID_DEL_PROYECTO --only firestore:rules,functions,hosting
```

## Disponibilidad de encargos

Los encargos están abiertos sin fecha límite. Las fichas muestran un plazo aproximado de 10 días hábiles. Los pedidos anteriores conservan la fecha estimada que se guardó al crearlos.

## Pagos y operación

- En el checkout el cliente elige la inicial entre el mínimo del método y el total del pedido. Esa cifra se precarga al reportar el primer abono, donde el cliente puede ajustarla dentro del mismo rango. La inicial mínima equivale a $15 USD en Bs por camiseta o 10 USDT por camiseta. El método y, para Bs, la tasa configurada se fijan al crear el encargo y se aplican también a sus abonos. La manga corta cuesta 35 USDT o el equivalente a 45 USD en bolívares a tasa BCV. En los modelos que ofrecen manga larga, esa variante cuesta 40 USDT o el equivalente a 50 USD en bolívares. La tarifa y la variante se guardan al crear el pedido.
- El cliente elige el importe, consulta el monto exacto en la moneda del pedido, hace la operación por fuera y reporta la referencia en su cuenta. La tienda coteja la referencia con un ingreso real en el panel de gestión. El saldo baja al confirmar el abono. Se admite un abono en revisión por pedido. Las referencias ya confirmadas quedan reservadas.
- El administrador puede avanzar el estado del encargo desde la confirmación de la inicial hasta la entrega. El sistema exige que el saldo esté cubierto antes de marcarlo como enviado.
- Firestore guarda la autorización comercial en `perfiles/{uid}` cuando el cliente cambia la casilla de su cuenta. El envío de campañas requerirá una herramienta de email marketing que respete esa preferencia, sincronice las bajas y tenga configurado el dominio remitente.

## Antes del lanzamiento

Confirma la política de entrega, tiempos, cancelaciones y devoluciones. Publica el aviso de privacidad, añade un canal de soporte y decide cómo se corregirán los casos de pagos duplicados, diferencias de importe o cambios de moneda. Valida los datos de cobro con la persona responsable del comercio.

Prueba registro, verificación, recuperación y acceso desde otro dispositivo. Con dos cuentas de cliente, comprueba que cada una solo vea sus pedidos. Prueba ambos mínimos y su rechazo por debajo del umbral, la confirmación de la inicial, un abono adicional, el rechazo de una referencia, los permisos de gestión y el estado de entrega. Verifica estas rutas en móvil y desde el dominio público con HTTPS. Revisa el catálogo de producción antes de habilitar cobros. Las futuras secciones pueden incorporarse sobre el catálogo y el mismo modelo de pedidos.

### Confirmaciones por Gmail con Spark

El código en `integraciones/correo` se instala como un proyecto privado de Google Apps Script propiedad de `flowdefutbol@gmail.com`. Copia `Code.gs` y el manifiesto `appsscript.json`. Configura la propiedad `AVISOS_TIENDA` con el correo que recibe las copias. La cuenta que instala el disparador necesita acceso IAM para leer los pedidos y actualizar el estado del envío en Firestore. Ejecuta `instalarEnvio` con la cuenta remitente, autoriza el acceso a Firestore y el envío de correo. El disparador se ejecuta cada cinco minutos.

Después de probar las reglas de Spark, crea un pedido de prueba con una cuenta verificada y comprueba los dos mensajes y el estado del envío. El script consulta solo los pedidos pendientes. Envía un resumen y mantiene el comprobante en Mi cuenta y Gestión. Si Gmail acepta un correo y Firestore falla justo al registrar el envío, un reintento puede duplicarlo.
