import { createHash } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";

import { inicialMinima, precios } from "./precios.js";

initializeApp();
const db = getFirestore();
const fecha = () => FieldValue.serverTimestamp();

function exigir(condicion, mensaje, codigo = "invalid-argument") {
  if (!condicion) throw new HttpsError(codigo, mensaje);
}

function usuario(request) {
  exigir(request.auth?.token.email_verified === true,
    "Inicia sesión y verifica tu correo.", "permission-denied");
  return request.auth;
}

function texto(valor, limite) {
  exigir(typeof valor === "string" && valor.trim().length > 0 &&
    valor.trim().length <= limite, "Revisa los campos del formulario.");
  return valor.trim();
}

function idValido(valor) {
  exigir(typeof valor === "string" && /^[^/]{1,128}$/.test(valor) &&
    valor !== "." && valor !== ".." && !/^__.*__$/.test(valor), "Identificador inválido.");
  return valor;
}

function ajuste(medio, configuracion) {
  exigir(medio === "VES" || medio === "USDT", "Elige una moneda de pago.");
  const datos = configuracion?.[medio];
  const tasa = medio === "VES" ? datos?.tasaBsPorUsd : 1;
  exigir(datos?.activo === true && typeof datos.instrucciones === "string" &&
    datos.instrucciones.trim() && Number.isFinite(tasa) && tasa > 0 && tasa <= 1e7,
  "Este medio de pago todavía no está habilitado.", "failed-precondition");
  return { tasa, instrucciones: datos.instrucciones };
}

export const mediosDePago = onCall(async (request) => {
  usuario(request);
  const config = (await db.doc("configuracion/pagos").get()).data();
  return ["VES", "USDT"].filter((medio) => {
    try {
      ajuste(medio, config);
      return true;
    } catch {
      return false;
    }
  });
});

export const crearPedido = onCall(async (request) => {
  const { uid, token } = usuario(request);
  const { clave, medio, montoInicial, lineas, nombre, telefono, estadoEntrega, ciudad, direccion } = request.data ?? {};
  exigir(typeof clave === "string" && /^[a-z0-9-]{36}$/.test(clave), "Solicitud inválida.");
  exigir(Array.isArray(lineas) && lineas.length > 0 && lineas.length <= 30,
    "El encargo admite entre 1 y 30 líneas.");
  const comprador = { nombre: texto(nombre, 100), telefono: texto(telefono, 30), email: token.email };
  const entrega = {
    estado: texto(estadoEntrega, 80), ciudad: texto(ciudad, 80), direccion: texto(direccion, 250),
  };
  const ref = db.collection("pedidos").doc(uid + "_" + clave);
  return db.runTransaction(async (tx) => {
    const existente = await tx.get(ref);
    if (existente.exists) return { id: ref.id };
    const [config, tandaDoc] = await tx.getAll(
      db.doc("configuracion/pagos"), db.doc("configuracionPublica/tanda")
    );
    const calendario = tandaDoc.data();
    if (tandaDoc.exists) {
      const cierre = calendario.cierre?.toMillis?.();
      const entrega = calendario.entrega?.toMillis?.();
      exigir(Number.isFinite(cierre) && entrega > cierre,
        "El calendario de encargos aún no está disponible.", "failed-precondition");
      exigir(Date.now() < cierre, "La tanda de encargos ya cerró.", "failed-precondition");
    }
    const pago = ajuste(medio, config.data());
    const ids = [...new Set(lineas.map((linea) => idValido(linea?.id)))];
    const docs = await tx.getAll(...ids.map((id) => db.collection("productos").doc(id)));
    const catalogo = new Map(docs.map((doc) => [doc.id, doc.data()]));
    const cantidades = new Map();
    const productos = lineas.map((linea) => {
      const { id, talla, dorsal, cantidad } = linea;
      const producto = catalogo.get(id);
      exigir(producto && producto.moneda === "USD" && producto.tallas?.includes(talla),
        "Una talla o camisa ya no está disponible.");
      exigir(Number.isInteger(cantidad) && cantidad > 0, "Cantidad inválida.");
      const acumulado = (cantidades.get(id) ?? 0) + cantidad;
      exigir(acumulado <= producto.stock, "La cantidad excede lo disponible para encargo.");
      cantidades.set(id, acumulado);
      exigir(dorsal === "Sin dorsal" || dorsal === "personalizado" ||
        producto.dorsales?.includes(dorsal), "Dorsal inválido.");
      const precio = precios[medio].unitario;
      const personalizacion = dorsal === "personalizado" ? {
        nombrePersonalizado: texto(linea.nombrePersonalizado, 50),
        numeroPersonalizado: texto(linea.numeroPersonalizado, 3),
      } : {};
      exigir(!personalizacion.numeroPersonalizado ||
        /^\d{1,3}$/.test(personalizacion.numeroPersonalizado), "Número de dorsal inválido.");
      return {
        id, equipo: producto.equipo, equipacion: producto.equipacion ?? "",
        temporada: producto.temporada ?? "", talla, dorsal, cantidad, precio, ...personalizacion,
      };
    });
    const total = productos.reduce((suma, item) => suma + item.precio * item.cantidad, 0);
    const unidades = productos.reduce((suma, item) => suma + item.cantidad, 0);
    const minimo = inicialMinima(medio, unidades);
    exigir(Number.isSafeInteger(total) && total <= 1e7, "Total inválido.");
    exigir(Number.isSafeInteger(montoInicial) && montoInicial >= minimo && montoInicial <= total,
      "La inicial debe cubrir el mínimo y no puede superar el total del encargo.");
    tx.create(ref, {
      uid, comprador, entrega, productos, total, inicial: minimo, montoInicial, medio, pago, abonado: 0,
      ...(calendario ? { entregaEstimada: calendario.entrega } : {}),
      pendiente: null, estado: "Esperando inicial", fecha: fecha(),
    });
    return { id: ref.id };
  });
});

export const reportarAbono = onCall(async (request) => {
  const { uid } = usuario(request);
  const { id, monto, referencia } = request.data ?? {};
  const codigo = texto(referencia, 120);
  exigir(/^[a-zA-Z0-9_-]{4,120}$/.test(codigo), "Escribe una referencia de pago válida.");
  exigir(Number.isSafeInteger(monto) && monto > 0, "Monto inválido.");
  const pedido = db.collection("pedidos").doc(idValido(id));
  return db.runTransaction(async (tx) => {
    const orden = (await tx.get(pedido)).data();
    exigir(orden?.uid === uid, "Pedido no disponible.", "permission-denied");
    const clave = createHash("sha256").update(orden.medio + ":" + codigo.toUpperCase()).digest("hex");
    const abono = pedido.collection("abonos").doc();
    const registro = db.collection("referenciasPago").doc(clave);
    const usado = (await tx.get(registro)).data();
    if (orden.pendiente === usado?.abono && usado?.pedido === id) return;
    exigir(!orden.pendiente, "Ya tienes un abono en revisión.", "failed-precondition");
    exigir(!usado, "Esta referencia ya se registró.", "already-exists");
    exigir(monto <= orden.total - orden.abonado, "El abono excede el saldo pendiente.");
    exigir(orden.abonado > 0 || monto >= orden.inicial, "El primer abono debe cubrir la inicial.");
    const montoMoneda = Math.round(monto * orden.pago.tasa);
    exigir(montoMoneda > 0, "El monto es demasiado bajo para este medio.");
    tx.set(abono, { monto, montoMoneda, referencia: codigo, claveReferencia: clave, estado: "En revisión", fecha: fecha() });
    tx.create(registro, { pedido: id, abono: abono.id });
    tx.update(pedido, { pendiente: abono.id });
  });
});

export const revisarAbono = onCall(async (request) => {
  const { uid, token } = usuario(request);
  exigir(token.admin === true, "Acceso exclusivo de la tienda.", "permission-denied");
  const { id, abonoId, aprobar } = request.data ?? {};
  exigir(typeof aprobar === "boolean", "Selecciona una decisión.");
  const pedido = db.collection("pedidos").doc(idValido(id));
  const abono = pedido.collection("abonos").doc(idValido(abonoId));
  return db.runTransaction(async (tx) => {
    const [ordenDoc, pagoDoc] = await tx.getAll(pedido, abono);
    const orden = ordenDoc.data();
    const pago = pagoDoc.data();
    const estado = aprobar ? "Confirmado" : "Rechazado";
    if (pago?.estado === estado) return;
    exigir(orden?.pendiente === abonoId && pago?.estado === "En revisión",
      "El abono ya fue revisado.", "failed-precondition");
    const abonado = orden.abonado + (aprobar ? pago.monto : 0);
    tx.update(abono, { estado, revisadoPor: uid, revisadoEl: fecha() });
    if (!aprobar) tx.delete(db.collection("referenciasPago").doc(pago.claveReferencia));
    tx.update(pedido, {
      abonado, pendiente: null,
      estado: aprobar && orden.estado === "Esperando inicial" ? "Encargo confirmado" : orden.estado,
    });
  });
});

export const actualizarEncargo = onCall(async (request) => {
  const { token } = usuario(request);
  exigir(token.admin === true, "Acceso exclusivo de la tienda.", "permission-denied");
  const { id, estado } = request.data ?? {};
  const pedido = db.collection("pedidos").doc(idValido(id));
  const siguiente = new Map([
    ["Encargo confirmado", "En preparación"], ["En preparación", "Listo para envío"],
    ["Listo para envío", "Enviado"], ["Enviado", "Entregado"],
  ]);
  return db.runTransaction(async (tx) => {
    const orden = (await tx.get(pedido)).data();
    exigir(orden && siguiente.has(orden.estado) && siguiente.get(orden.estado) === estado,
      "El estado del pedido cambió.", "failed-precondition");
    exigir(estado !== "Enviado" || orden.abonado === orden.total,
      "Confirma el saldo completo antes de marcar el encargo como enviado.", "failed-precondition");
    tx.update(pedido, { estado });
  });
});

export const guardarPreferencia = onCall(async (request) => {
  const { uid, token } = usuario(request);
  const { marketing } = request.data ?? {};
  exigir(typeof marketing === "boolean", "Preferencia inválida.");
  await db.collection("perfiles").doc(uid).set({
    email: token.email, marketing, actualizadoEl: fecha(), versionConsentimiento: 1,
  }, { merge: true });
});
