const PROYECTO = "mi-app-react-67b2e";
const AVISOS_TIENDA = PropertiesService.getScriptProperties().getProperty("AVISOS_TIENDA");
const TIENDA = "https://flowdefutbol.com/mi-cuenta";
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
  return firestore(`https://firestore.googleapis.com/v1/${pedido.name}?updateMask.fieldPaths=${campo}&currentDocument.updateTime=${encodeURIComponent(pedido.updateTime)}`, "patch", {
    fields: { [campo]: valor },
  });
}

function enviarUnaVez(pedido, campo, correo, asunto, cuerpo) {
  const estado = pedido.fields[campo]?.stringValue;
  if (estado === "enviado") return pedido;
  if (estado === "reservado") throw new Error(`Envío de ${campo} pendiente de revisión manual`);
  pedido = marcarEnvio(pedido, campo, { stringValue: "reservado" });
  MailApp.sendEmail(correo, asunto, cuerpo, { name: "Flow de Fútbol" });
  return marcarEnvio(pedido, campo, { stringValue: "enviado" });
}

function fechaEstimada(datos) {
  const timestamp = datos.entregaEstimada?.timestampValue;
  return timestamp ? Utilities.formatDate(new Date(timestamp), "America/Caracas", "dd/MM/yyyy") : null;
}

function resumirPedido(pedido) {
  const datos = pedido.fields;
  const numero = pedido.name.split("/").pop();
  const medio = datos.medio.stringValue === "VES" ? "Pago móvil" : "USDT";
  const tasa = Number(datos.tasa.doubleValue ?? datos.tasa.integerValue);
  const moneda = medio === "Pago móvil" ? "Bs" : "USDT";
  const importe = (campo) => `${(Math.round(Number(datos[campo].integerValue) * tasa) / 100).toFixed(2)} ${moneda}`;
  const fecha = fechaEstimada(datos);
  const camisas = datos.productos.arrayValue.values.map(({ mapValue: { fields: linea } }) => {
    const dorsal = linea.dorsal?.stringValue;
    const detalle = dorsal === "personalizado"
      ? `${linea.nombrePersonalizado.stringValue} #${linea.numeroPersonalizado.stringValue}`
      : dorsal;
    return [`${linea.cantidad.integerValue} × ${linea.equipo.stringValue}`, linea.equipacion?.stringValue,
      linea.temporada?.stringValue, `talla ${linea.talla.stringValue}`,
      linea.manga?.stringValue && `manga ${linea.manga.stringValue}`, detalle].filter(Boolean).join(" · ");
  });
  return {
    correo: datos.comprador.mapValue.fields.email.stringValue,
    asunto: `Recibimos tu encargo ${numero.slice(-8).toUpperCase()} · Flow de Fútbol`,
    cuerpo: [
      "Recibimos el encargo y el comprobante. La tienda revisará la inicial.",
      ...camisas, "", `Medio de pago: ${medio}`, `Total: ${importe("total")}`,
      `Inicial reportada: ${importe("montoInicial")}`,
      fecha ? `Llegada estimada: ${fecha}` : "Fecha de entrega por confirmar.",
      "", `Puedes consultar el estado en Mi cuenta: ${TIENDA}`,
    ].join("\n"),
  };
}

function pedidosConCorreoPendiente(campo, valor = { booleanValue: true }) {
  return firestore(`${DOCUMENTOS}:runQuery`, "post", {
    structuredQuery: {
      from: [{ collectionId: "pedidos" }],
      where: { fieldFilter: { field: { fieldPath: campo }, op: "EQUAL", value: valor } },
      limit: 20,
    },
  });
}

function enviarAvisosDePago() {
  for (const { document: pedido } of pedidosConCorreoPendiente("correoPagoPendiente")) {
    if (!pedido || MailApp.getRemainingDailyQuota() === 0) break;
    try {
      const datos = pedido.fields;
      const correo = datos.comprador.mapValue.fields.email.stringValue;
      const fecha = fechaEstimada(datos);
      const numero = pedido.name.split("/").pop().slice(-8).toUpperCase();
      const enviado = enviarUnaVez(pedido, "correoPagoEstado", correo,
        `Pago confirmado · Encargo ${numero} · Flow de Fútbol`,
        [
          "Hemos confirmado el pago de tu inicial y anotado tu pedido.",
          fecha ? `La fecha estimada de entrega es el ${fecha}.` : "Fecha de entrega por confirmar.",
          "Gracias por confiar en Flow de Fútbol.",
          "Si tienes alguna duda, escríbenos por WhatsApp al 04123518274: https://wa.me/584123518274",
        ].join("\n\n"));
      marcarEnvio(enviado, "correoPagoPendiente", { booleanValue: false });
    } catch (error) {
      console.error(error.message);
    }
  }
}

function enviarSeguimiento(campo, asunto, redactar) {
  for (const { document: pedido } of pedidosConCorreoPendiente(campo, { stringValue: "pendiente" })) {
    if (!pedido || MailApp.getRemainingDailyQuota() === 0) break;
    try {
      const datos = pedido.fields;
      const saldoPendiente = Number(datos.abonado.integerValue) < Number(datos.total.integerValue);
      const mensaje = redactar(datos, saldoPendiente);
      if (!mensaje) {
        marcarEnvio(pedido, campo, { stringValue: "omitido" });
        continue;
      }
      const correo = datos.comprador.mapValue.fields.email.stringValue;
      const numero = pedido.name.split("/").pop().slice(-8).toUpperCase();
      enviarUnaVez(pedido, campo, correo, `${asunto} · Encargo ${numero} · Flow de Fútbol`, [
        mensaje,
        "Gracias por comprar en Flow de Fútbol. Si tienes dudas, escríbenos por WhatsApp: https://wa.link/1d4u25",
      ].join("\n\n"));
    } catch (error) {
      console.error(error.message);
    }
  }
}

function enviarConfirmaciones() {
  if (!AVISOS_TIENDA) throw new Error("Configura AVISOS_TIENDA en las propiedades del script.");
  const bloqueo = LockService.getScriptLock();
  if (!bloqueo.tryLock(1000)) return;
  try {
    const registros = pedidosConCorreoPendiente("correoPendiente");
    for (const { document } of registros) {
      let pedido = document;
      if (!pedido || MailApp.getRemainingDailyQuota() === 0) break;
      try {
        const mensaje = resumirPedido(pedido);
        if (!pedido.fields.correoClienteEnviado?.booleanValue) {
          pedido = enviarUnaVez(pedido, "correoClienteEstado", mensaje.correo, mensaje.asunto, mensaje.cuerpo);
        }
        if (MailApp.getRemainingDailyQuota() === 0) break;
        const cuerpoTienda = `${mensaje.cuerpo}\n\nCorreo del cliente: ${mensaje.correo}`;
        pedido = enviarUnaVez(pedido, "correoTiendaEstado", AVISOS_TIENDA, mensaje.asunto, cuerpoTienda);
        marcarEnvio(pedido, "correoPendiente", { booleanValue: false });
      } catch (error) {
        console.error(error.message);
      }
    }
    enviarAvisosDePago();
    enviarSeguimiento("correoRecordatorioEstado", "Recordatorio de pago", (datos, saldoPendiente) => {
      const fecha = fechaEstimada(datos);
      if (!saldoPendiente || !fecha) return null;
      return `¡Hola! La fecha estimada de llegada de tu camiseta es el ${fecha}. Antes de la entrega o el envío, recuerda completar el saldo de tu pedido. Puedes consultarlo en Mi cuenta: ${TIENDA}`;
    });
    enviarSeguimiento("correoLlegadaEstado", "¡Tu pedido ya llegó!", (_, saldoPendiente) =>
      `¡Tu pedido ya llegó! Pronto te contactaremos para coordinar el retiro o el envío.${
        saldoPendiente ? " También verificaremos el pago del saldo antes de la entrega." : ""
      }`);

  } finally {
    bloqueo.releaseLock();
  }
}
