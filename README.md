# Flow de Fútbol

Tienda de camisas de fútbol por encargo. React y Vite sirven el catálogo y la cuenta del cliente. Firebase Authentication identifica al cliente, Firestore guarda los datos y Cloud Functions valida los encargos y los abonos.

## Ejecutar el proyecto

Con Node.js 22.12 o posterior, copia `.env.example` a `.env.local` y completa la configuración pública de la app web de Firebase. Ejecuta:

```sh
npm ci
npm ci --prefix functions
npm run dev
```

El frontend usa `VITE_BASE_PATH=/` para un dominio raíz o Firebase Hosting. El valor predeterminado sin configuración conserva la ruta del proyecto en GitHub Pages. Firebase Hosting incluye la regla para abrir rutas como `/mi-cuenta` directamente.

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

## Calendario de encargos

Crea `configuracionPublica/tanda` en Firestore con dos campos de tipo **timestamp**, `cierre` y `entrega`. Usa la fecha y hora de Venezuela al programarlos. El aviso muestra el tiempo restante, la fecha de cierre y la entrega estimada. Después del cierre se bloquean los encargos nuevos. Los pedidos ya creados conservan su fecha estimada y pueden seguir reportando abonos. Para abrir la siguiente tanda, actualiza ambos campos. Si el documento no existe, el aviso se oculta y no se aplica un cierre programado. Guarda en ese documento únicamente datos públicos.

## Pagos y operación

- En el checkout el cliente elige la inicial entre el mínimo del método y el total del pedido. Esa cifra se precarga al reportar el primer abono, donde el cliente puede ajustarla dentro del mismo rango. La inicial mínima se aplica al encargo completo. Son $15 USD equivalentes en Bs o 10 USDT. El método y, para Bs, la tasa configurada se fijan al crear el encargo y se aplican también a sus abonos. La tarifa es de 45 USDT por camisa para Binance o el equivalente a 55 USD en bolívares. La política de precios para encargos nuevos se aplica en el checkout y en Cloud Functions.
- El cliente elige el importe, consulta el monto exacto en la moneda del pedido, hace la operación por fuera y reporta la referencia en su cuenta. La tienda coteja la referencia con un ingreso real en el panel de gestión. El saldo baja al confirmar el abono. Se admite un abono en revisión por pedido. Las referencias ya confirmadas quedan reservadas.
- El administrador puede avanzar el estado del encargo desde la confirmación de la inicial hasta la entrega. El sistema exige que el saldo esté cubierto antes de marcarlo como enviado.
- Firestore guarda la autorización comercial en `perfiles/{uid}` cuando el cliente cambia la casilla de su cuenta. El envío de campañas requerirá una herramienta de email marketing que respete esa preferencia, sincronice las bajas y tenga configurado el dominio remitente.

## Antes del lanzamiento

Confirma la política de entrega, tiempos, cancelaciones y devoluciones. Publica el aviso de privacidad, añade un canal de soporte y decide cómo se corregirán los casos de pagos duplicados, diferencias de importe o cambios de moneda. Valida los datos de cobro con la persona responsable del comercio.

Prueba registro, verificación, recuperación y acceso desde otro dispositivo. Con dos cuentas de cliente, comprueba que cada una solo vea sus pedidos. Prueba ambos mínimos y su rechazo por debajo del umbral, la confirmación de la inicial, un abono adicional, el rechazo de una referencia, los permisos de gestión y el estado de entrega. Verifica estas rutas en móvil y desde el dominio público con HTTPS. Revisa el catálogo de producción antes de habilitar cobros. Las futuras secciones pueden incorporarse sobre el catálogo y el mismo modelo de pedidos.
