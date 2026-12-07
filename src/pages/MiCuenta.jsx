import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, orderBy, query, setDoc, updateDoc, where } from "firebase/firestore";
import { Link, useParams } from "react-router-dom";
import Sesion from "../components/Sesion";
import { db } from "../firebase/config";
import { centavos, fechaEntrega, llamar, nombreEntrega, nombreMedio, usd } from "../firebase/tienda";
import { descargarComprobante } from "../firebase/pedidosSpark";
import { nombreManga } from "../../functions/precios";
import "./checkout.css";

const siguienteEstado = {
  "Encargo confirmado": "En preparación",
  "En preparación": "Listo para envío",
  "Listo para envío": "Enviado",
  Enviado: "Entregado",
};

function moneda(orden, montoMoneda) {
  const monto = (montoMoneda / 100).toLocaleString("es-VE", {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  return orden.medio === "VES" ? `Bs ${monto}` : `${monto} USDT`;
}

function Preferencias({ uid }) {
  const [marketing, setMarketing] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState("");

  useEffect(() => onSnapshot(doc(db, "perfiles", uid), (perfil) => {
    setMarketing(perfil.data()?.marketing === true);
  }, () => setMensaje("No se pudo cargar tu preferencia de correo.")), [uid]);

  async function guardar() {
    setOcupado(true);
    setMensaje("");
    try {
      await setDoc(doc(db, "perfiles", uid), { marketing: !marketing });
      setMensaje("Preferencia guardada.");
    } catch {
      setMensaje("No se pudo guardar la preferencia.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="checkout-resumen">
      <h2>Preferencias de correo</h2>
      <p>Puedes aceptar o retirar el permiso para recibir novedades y ofertas de Flow de Fútbol.</p>
      <label>
        <input type="checkbox" className="form-check-input me-2" checked={marketing === true}
          disabled={marketing === null || ocupado} onChange={guardar} />
        Quiero recibir novedades y ofertas por correo.
      </label>
      {mensaje && <p role="status">{mensaje}</p>}
    </section>
  );
}

function FormularioAbono({ orden, ejecutar, ocupado }) {
  const minimo = orden.abonado > 0 ? 1 : orden.inicial;
  const [importe, setImporte] = useState(((orden.abonado ? minimo : (orden.montoInicial ?? minimo)) / 100).toFixed(2));
  const [mostrarReferencia, setMostrarReferencia] = useState(false);
  const monto = centavos(importe);
  const saldo = orden.total - orden.abonado;
  const montoMoneda = Math.round(monto * orden.pago.tasa);
  const valido = monto >= minimo && monto <= saldo && montoMoneda > 0;

  return (
    <form className="tienda-form" onSubmit={(event) => {
      event.preventDefault();
      if (!valido || ocupado) return;
      if (!mostrarReferencia) {
        setMostrarReferencia(true);
        return;
      }
      const referencia = new FormData(event.currentTarget).get("referencia");
      ejecutar("reportarAbono", { monto, referencia });
    }}>
      <h3>{orden.abonado ? "Hacer un abono" : "Pagar la inicial"}</h3>
      <label>Monto a abonar en USD
        <input className="form-control" type="number" inputMode="decimal" step="0.01"
          min={(minimo / 100).toFixed(2)} max={(saldo / 100).toFixed(2)}
          value={importe} onChange={(event) => {
            setImporte(event.target.value);
            setMostrarReferencia(false);
          }} required />
      </label>
      <p>Mínimo {usd(minimo)} · Saldo pendiente {usd(saldo)}</p>
      {mostrarReferencia && valido && (
        <>
          <p><strong>Monto exacto de la operación {moneda(orden, montoMoneda)}</strong></p>
          <p className="instrucciones-pago">{orden.pago.instrucciones}</p>
          <label>Referencia de la operación
            <input className="form-control" name="referencia" required minLength={4} maxLength={120}
              pattern={String.raw`[a-zA-Z0-9_\-]{4,120}`} autoComplete="off" />
          </label>
        </>
      )}
      <button className="btn btn-dark" disabled={!valido || ocupado}>
        {mostrarReferencia ? "Reportar pago" : "Ver instrucciones de pago"}
      </button>
    </form>
  );
}

function DetallePedido({ id, admin, productos }) {
  const [orden, setOrden] = useState(undefined);
  const [abonos, setAbonos] = useState([]);
  const [error, setError] = useState("");
  const [errorHistorial, setErrorHistorial] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => onSnapshot(doc(db, "pedidos", id), (pedido) => {
    setOrden(pedido.data() ?? null);
  }, () => setOrden(null)), [id]);

  useEffect(() => onSnapshot(query(collection(db, "pedidos", id, "abonos"), orderBy("fecha", "desc")),
    (resultado) => setAbonos(resultado.docs.map((pago) => ({ id: pago.id, ...pago.data() }))),
    () => setErrorHistorial(true)), [id]);

  async function ejecutar(accion, campos) {
    setOcupado(true);
    setError("");
    try {
      await llamar(accion, { id, ...campos });
    } catch (e) {
      setError(e.message || "No se pudo guardar el cambio.");
    } finally {
      setOcupado(false);
    }
  }

  async function verComprobante() {
    setError("");
    try {
      const url = URL.createObjectURL(await descargarComprobante(id));
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = "comprobante-inicial.jpg";
      enlace.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setError("No se pudo descargar el comprobante.");
    }
  }

  async function actualizarSpark(estado, abonado) {
    setOcupado(true);
    setError("");
    try {
      await updateDoc(doc(db, "pedidos", id), {
        estado, abonado,
        ...(orden.estado === "Inicial en revisión" && estado === "Encargo confirmado" && { correoPagoPendiente: true }),
      });
    } catch {
      setError("No se pudo actualizar el encargo.");
    } finally {
      setOcupado(false);
    }
  }

  async function programarCorreo(campo) {
    setOcupado(true);
    setError("");
    try {
      await updateDoc(doc(db, "pedidos", id), { [campo]: "pendiente" });
    } catch {
      setError("No se pudo programar el correo. Actualiza el pedido y vuelve a intentarlo.");
    } finally {
      setOcupado(false);
    }
  }

  if (orden === undefined) return <p role="status">Cargando encargo…</p>;
  if (!orden) return <p role="alert">Este encargo no está disponible en tu cuenta.</p>;
  const saldo = orden.total - orden.abonado;
  const siguiente = siguienteEstado[orden.estado];
  const inicialEnRevision = orden.flujo === "spark" && orden.estado === "Inicial en revisión";
  const correos = [
    {
      campo: "correoRecordatorioEstado",
      titulo: "Enviar recordatorio de pago",
      visible: saldo > 0 && orden.entregaEstimada && ["Encargo confirmado", "En preparación", "Listo para envío"].includes(orden.estado),
    },
    {
      campo: "correoLlegadaEstado",
      titulo: "Enviar aviso de llegada",
      visible: orden.estado === "Listo para envío",
    },
  ];
  return (
    <section className="checkout-resumen">
      <h2>Encargo {id.slice(-8).toUpperCase()}</h2>
      <p><strong>{orden.estado}</strong> · {nombreMedio[orden.medio]}</p>
      {admin && <p>{orden.comprador.nombre} · {orden.comprador.email} · {orden.comprador.telefono}</p>}
      {orden.entregaEstimada && (
        <p>Entrega estimada el {fechaEntrega(orden.entregaEstimada.toMillis())}.</p>
      )}
      {orden.entrega && (
        <p>{orden.entrega.metodo
          ? nombreEntrega[orden.entrega.metodo]
          : `Entrega en ${orden.entrega.direccion}, ${orden.entrega.ciudad}, ${orden.entrega.estado}`}</p>
      )}
      {orden.entrega?.agencia && (
        <dl>
          <dt>Cédula</dt><dd>{orden.entrega.cedula}</dd>
          <dt>Ciudad</dt><dd>{orden.entrega.ciudad}</dd>
          <dt>Empresa de envío</dt><dd>{orden.entrega.agencia}</dd>
          <dt>Dirección de la agencia</dt><dd>{orden.entrega.direccion}</dd>
        </dl>
      )}
      <ul className="pedido-productos">
        {orden.productos.map((item, i) => {
          const producto = productos.find(({ id, idAnterior }) =>
            String(id) === String(item.id) || (idAnterior != null && String(idAnterior) === String(item.id)));
          const ruta = typeof item.imagen === "string" ? item.imagen : producto?.imagen;
          const imagen = typeof ruta === "string" ? ruta.replace(/^\/+/, "") : "";
          const imagenLocal = /^images\/[\w.-]+\.(?:avif|webp|png|jpe?g)$/i.test(imagen);
          return (
            <li key={i}>
              {imagenLocal && <img src={`${import.meta.env.BASE_URL}${imagen}`} alt="" loading="lazy" />}
              <span>{item.cantidad} × {item.equipo} · {item.equipacion} · {item.temporada} · Talla {item.talla}{item.manga && ` · ${nombreManga[item.manga]}`} · {
                item.dorsal === "personalizado" ? `${item.nombrePersonalizado} #${item.numeroPersonalizado}` : item.dorsal
              }</span>
            </li>
          );
        })}
      </ul>
      <dl className="saldos-pedido">
        <div><dt>Total</dt><dd>{usd(orden.total)}</dd></div>
        {inicialEnRevision && <div><dt>Inicial reportada</dt><dd>{usd(orden.montoInicial)}</dd></div>}
        <div><dt>Abonos confirmados</dt><dd>{usd(orden.abonado)}</dd></div>
        <div><dt>Saldo pendiente</dt><dd>{usd(saldo)}</dd></div>
      </dl>
      {inicialEnRevision && (
        <p>Si se confirma la inicial, tu saldo será de <strong>{usd(saldo - orden.montoInicial)}</strong>.</p>
      )}
      {orden.flujo === "spark" && (
        <div className="sesion-acciones">
          <button className="btn btn-outline-dark" onClick={verComprobante}>Descargar comprobante inicial</button>
          {admin && saldo > 0 && ["Encargo confirmado", "En preparación", "Listo para envío"].includes(orden.estado) && (
            <button className="btn btn-outline-dark" disabled={ocupado} onClick={() => {
              if (window.confirm("¿Confirmas que la tienda recibió el saldo completo?")) actualizarSpark(orden.estado, orden.total);
            }}>Marcar saldo como pagado</button>
          )}
          {admin && inicialEnRevision && (
            <>
              <button className="btn btn-dark" disabled={ocupado}
                onClick={() => {
                  if (window.confirm("¿Confirmas que la tienda recibió y verificó la inicial?")) actualizarSpark("Encargo confirmado", orden.montoInicial);
                }}>Confirmar inicial recibida</button>
              <button className="btn btn-outline-dark" disabled={ocupado}
                onClick={() => {
                  if (window.confirm("¿Quieres rechazar este comprobante?")) actualizarSpark("Inicial rechazada", 0);
                }}>Rechazar comprobante</button>
            </>
          )}
        </div>
      )}
      {!!orden.pendiente && <p role="status">Hay un abono en revisión.</p>}
      {orden.flujo !== "spark" && !admin && saldo > 0 && !orden.pendiente && (
        <FormularioAbono key={orden.abonado} orden={orden} ejecutar={ejecutar} ocupado={ocupado} />
      )}
      {admin && siguiente && (
        <button className="btn btn-outline-dark" disabled={ocupado || (siguiente === "Enviado" && saldo > 0)}
          onClick={() => orden.flujo === "spark" ? actualizarSpark(siguiente, orden.abonado) : ejecutar("actualizarEncargo", { estado: siguiente })}>Marcar como {siguiente.toLowerCase()}</button>
      )}
      {admin && orden.flujo === "spark" && (
        <div className="sesion-acciones">
          {correos.map(({ campo, titulo, visible }) => {
            const estado = orden[campo];
            if (!visible && !estado) return null;
            return (
              <div key={campo}>
                {estado ? (
                  <p className="mb-0" role="status">{titulo.replace("Enviar ", "")} · {{
                    pendiente: "En cola", reservado: "En proceso o pendiente de revisión", enviado: "Enviado", omitido: "Saldo pagado",
                  }[estado]}</p>
                ) : (
                  <button type="button" className="btn btn-outline-dark" disabled={ocupado}
                    onClick={() => programarCorreo(campo)}>{titulo}</button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {error && <p role="alert" className="text-danger">{error}</p>}
      {errorHistorial && <p role="alert">No se pudo cargar el historial de abonos.</p>}
      {abonos.length > 0 && (
        <div className="historial-abonos">
          <h3>Historial de abonos</h3>
          <ul className="list-group">
            {abonos.map((abono) => (
              <li className="list-group-item" key={abono.id}>
                <strong>{moneda(orden, abono.montoMoneda)}</strong> · {abono.estado}
                <p className="mb-1">Referencia {abono.referencia}</p>
                {admin && orden.pendiente === abono.id && abono.estado === "En revisión" && (
                  <div className="sesion-acciones">
                    <button className="btn btn-dark" disabled={ocupado} onClick={() => {
                      if (window.confirm("¿Confirmas que recibiste el importe y coincide con esta referencia?")) {
                        ejecutar("revisarAbono", { abonoId: abono.id, aprobar: true });
                      }
                    }}>Confirmar recepción</button>
                    <button className="btn btn-outline-dark" disabled={ocupado} onClick={() => {
                      if (window.confirm("¿Quieres rechazar este reporte de abono?")) {
                        ejecutar("revisarAbono", { abonoId: abono.id, aprobar: false });
                      }
                    }}>Rechazar reporte</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function ListaPedidos({ uid, admin }) {
  const [pedidos, setPedidos] = useState(undefined);
  useEffect(() => {
    const pedidosRef = collection(db, "pedidos");
    const consulta = admin ? query(pedidosRef, orderBy("fecha", "desc")) :
      query(pedidosRef, where("uid", "==", uid));
    return onSnapshot(consulta, (docs) => {
      const items = docs.docs.map((pedido) => ({ id: pedido.id, ...pedido.data() }));
      setPedidos(items.sort((a, b) => (b.fecha?.seconds ?? 0) - (a.fecha?.seconds ?? 0)));
    }, () => setPedidos(null));
  }, [uid, admin]);

  return (
    <section className="checkout-resumen">
      <h2>{admin ? "Pedidos de la tienda" : "Mis encargos"}</h2>
      {pedidos === undefined && <p role="status">Cargando encargos…</p>}
      {pedidos === null && <p role="alert">No se pudieron cargar los encargos.</p>}
      {pedidos?.length === 0 && <p>Todavía no hay encargos. {!admin && <Link to="/catalogo" className="btn btn-sm btn-outline-dark">Ver catálogo</Link>}</p>}
      {!!pedidos?.length && (
        <ul className="list-group">
          {pedidos.map((pedido) => (
            <li className="list-group-item pedidos-fila" key={pedido.id}>
              <div>
                <strong>{pedido.productos.map((item) => item.equipo).join(", ")}</strong>
                <div>{pedido.estado}{pedido.pendiente && " · Abono en revisión"}</div>
                <div>Saldo pendiente {usd(pedido.total - pedido.abonado)}</div>
              </div>
              <Link to={`/${admin ? "gestion" : "mi-cuenta"}/${pedido.id}`} className="btn btn-outline-dark">Ver encargo</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function MiCuenta({ gestion = false, productos = [] }) {
  const { id } = useParams();
  return (
    <section className="checkout">
      <h1>{gestion ? "Gestión de encargos" : "Mi cuenta"}</h1>
      <Sesion>{({ user, admin }) => {
        if (gestion && !admin) return <p role="alert">Esta página es exclusiva de la tienda.</p>;
        return (
          <div className="cuenta-panel">
            {admin && !gestion && <Link to="/gestion" className="btn btn-sm btn-outline-dark me-auto">Gestionar encargos de la tienda</Link>}
            {id ? (
              <>
                <Link to={gestion ? "/gestion" : "/mi-cuenta"} className="btn btn-sm btn-outline-dark me-auto">Volver a los encargos</Link>
                <DetallePedido key={id} id={id} admin={gestion} productos={productos} />
              </>
            ) : <ListaPedidos uid={user.uid} admin={gestion} />}
            {!gestion && !id && <Preferencias uid={user.uid} />}
          </div>
        );
      }}</Sesion>
    </section>
  );
}
