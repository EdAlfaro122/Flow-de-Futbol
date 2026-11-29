const PROYECTO = "mi-app-react-67b2e";
const AVISOS_TIENDA = PropertiesService.getScriptProperties().getProperty("AVISOS_TIENDA");
const TIENDA = "https://edalfaro122.github.io/Flow-de-Futbol/";
const DOCUMENTOS = `https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents`;

function instalarEnvio() {
  if (ScriptApp.getProjectTriggers().some((trigger) => trigger.getHandlerFunction() === "enviarConfirmaciones")) return;
  ScriptApp.newTrigger("enviarConfirmaciones").timeBased().everyMinutes(5).create();
}

function firestore(url, metodo, datos) {
  const respuesta = UrlFetchApp.fetch(url, {
    method: metodo,
    contentType: "application/json",
    headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` },
    payload: JSON.stringify(datos),
    muteHttpExceptions: true,
  });
  if (respuesta.getResponseCode() >= 300) {
    throw new Error(`Firestore respondió con HTTP ${respuesta.getResponseCode()}`);
  }
  return JSON.parse(respuesta.getContentText());
}

function marcarEnvio(pedido, campo, valor) {
  const ruta = pedido.name.split("/documents/")[1];
  firestore(`${DOCUMENTOS}/${ruta}?updateMask.fieldPaths=${campo}`, "patch", {
    fields: { [campo]: valor },
  });
}

function resumirPedido(pedido) {
  const datos = pedido.fields;
  const numero = pedido.name.split("/").pop();
  const medio = datos.medio.stringValue === "VES" ? "Pago móvil" : "USDT";
  const tasa = Number(datos.tasa.doubleValue ?? datos.tasa.integerValue);
  const moneda = medio === "Pago móvil" ? "Bs" : "USDT";
  const importe = (campo) => `${(Math.round(Number(datos[campo].integerValue) * tasa) / 100).toFixed(2)} ${moneda}`;
  const fecha = Utilities.formatDate(new Date(datos.entregaEstimada.timestampValue), "America/Caracas", "dd/MM/yyyy");
  const camisas = datos.productos.arrayValue.values.map(({ mapValue: { fields: linea } }) => {
    const dorsal = linea.dorsal?.stringValue;
    const detalle = dorsal === "personalizado"
      ? `${linea.nombrePersonalizado.stringValue} #${linea.numeroPersonalizado.stringValue}`
      : dorsal;
    return [`${linea.cantidad.integerValue} × ${linea.equipo.stringValue}`, linea.equipacion?.stringValue,
      linea.temporada?.stringValue, `talla ${linea.talla.stringValue}`, detalle].filter(Boolean).join(" · ");
  });
  return {
    correo: datos.comprador.mapValue.fields.email.stringValue,
    asunto: `Recibimos tu encargo ${numero.slice(-8).toUpperCase()} · Flow de Fútbol`,
    cuerpo: [
      "Recibimos el encargo y el comprobante. La tienda revisará la inicial.",
      ...camisas, "", `Medio de pago: ${medio}`, `Total: ${importe("total")}`,
      `Inicial reportada: ${importe("montoInicial")}`, `Llegada estimada: ${fecha}`,
      "", `Puedes consultar el estado en Mi cuenta: ${TIENDA}`,
    ].join("\n"),
  };
}

function enviarConfirmaciones() {
  if (!AVISOS_TIENDA) throw new Error("Configura AVISOS_TIENDA en las propiedades del script.");
  const bloqueo = LockService.getScriptLock();
  if (!bloqueo.tryLock(1000)) return;
  try {
    const registros = firestore(`${DOCUMENTOS}:runQuery`, "post", {
      structuredQuery: {
        from: [{ collectionId: "pedidos" }],
        where: { fieldFilter: { field: { fieldPath: "correoPendiente" }, op: "EQUAL", value: { booleanValue: true } } },
        limit: 20,
      },
    });
    for (const { document: pedido } of registros) {
      if (!pedido || MailApp.getRemainingDailyQuota() === 0) break;
      try {
        const mensaje = resumirPedido(pedido);
        if (!pedido.fields.correoClienteEnviado?.booleanValue) {
          MailApp.sendEmail(mensaje.correo, mensaje.asunto, mensaje.cuerpo, { name: "Flow de Fútbol" });
          marcarEnvio(pedido, "correoClienteEnviado", { booleanValue: true });
        }
        if (MailApp.getRemainingDailyQuota() === 0) break;
        const cuerpoTienda = `${mensaje.cuerpo}\n\nCorreo del cliente: ${mensaje.correo}`;
        MailApp.sendEmail(AVISOS_TIENDA, mensaje.asunto, cuerpoTienda, { name: "Flow de Fútbol" });
        marcarEnvio(pedido, "correoPendiente", { booleanValue: false });
      } catch (error) {
        console.error(error.name);
      }
    }
  } finally {
    bloqueo.releaseLock();
  }
}
