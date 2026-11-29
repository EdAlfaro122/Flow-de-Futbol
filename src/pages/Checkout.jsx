import { useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";
import { CartContext } from "../context/CartContext";
import AvisoTanda from "../components/AvisoTanda";
import Sesion from "../components/Sesion";
import { db } from "../firebase/config";
import { prepararComprobante, referenciaPedido, guardarPedido } from "../firebase/pedidosSpark";
import { centavos, nombreMedio } from "../firebase/tienda";
import { inicialMinima, precios } from "../../functions/precios";
import "./checkout.css";

function CrearEncargo({ carrito, vaciarCarrito, user, tanda, medio }) {
  const navigate = useNavigate();
  const tarifa = Object.hasOwn(precios, medio) ? precios[medio] : null;
  const [config, setConfig] = useState(undefined);
  const unidades = carrito.reduce((suma, item) => suma + item.cantidad, 0);
  const minimo = tarifa ? inicialMinima(medio, unidades) : 0;
  const [importe, setImporte] = useState(minimo ? (minimo / 100).toFixed(2) : "");
  const [captura, setCaptura] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const intento = useRef(null);
  const envio = useRef(false);

  useEffect(() => onSnapshot(doc(db, "configuracionPublica", "pagos"), (snap) => {
    setConfig(snap.data() ?? null);
  }, () => setConfig(null)), []);

  if (!tarifa) return <p><Link to="/carrito">Elige el medio de pago en el carrito</Link>.</p>;
  const pago = config?.[medio];
  const tasa = medio === "VES" ? pago?.tasaBsPorUsd : 1;
  const habilitado = pago?.activo === true && pago.instrucciones?.trim() &&
    Number.isFinite(tasa) && tasa > 0 && tasa <= 1e7;
  const total = unidades * tarifa.unitario;
  const inicial = centavos(importe);
  const valido = inicial >= minimo && inicial <= total;
  const formato = (cent) => (cent / 100).toLocaleString("es-VE", {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  const monto = (cent) => `${formato(Math.round(cent * tasa))} ${medio === "VES" ? "Bs" : "USDT"}`;

  async function crear(event) {
    event.preventDefault();
    if (envio.current || !valido || !captura || !habilitado || tanda.cerrada) return;
    const datos = new FormData(event.currentTarget);
    const pedido = {
      uid: user.uid, medio, total, unidades, inicial: minimo, montoInicial: inicial,
      abonado: 0, estado: "Inicial en revisión", flujo: "spark", correoPendiente: true,
      tasa, entregaEstimada: tanda.entrega,
      comprador: { email: user.email, nombre: datos.get("nombre").trim(), telefono: datos.get("telefono").trim() },
      entrega: { estado: datos.get("estado").trim(), ciudad: datos.get("ciudad").trim(), direccion: datos.get("direccion").trim() },
      productos: carrito.map(({ id, equipo, equipacion, temporada, talla, dorsal, cantidad, nombrePersonalizado, numeroPersonalizado }) => ({
        id: String(id), equipo, equipacion: equipacion ?? "", temporada: temporada ?? "", talla, dorsal,
        cantidad, precio: tarifa.unitario, nombrePersonalizado: nombrePersonalizado ?? "",
        numeroPersonalizado: numeroPersonalizado ?? "",
      })),
    };
    envio.current = true;
    setOcupado(true);
    setError("");
    try {
      intento.current ??= referenciaPedido();
      const comprobante = await prepararComprobante(captura);
      await guardarPedido(intento.current, pedido, comprobante);
      vaciarCarrito();
      navigate(`/mi-cuenta/${intento.current.id}`, { replace: true });
    } catch {
      setError("No pudimos registrar tu encargo. Comprueba que la captura sea legible y que la tanda siga abierta, y reintenta.");
    } finally {
      envio.current = false;
      setOcupado(false);
    }
  }

  return (
    <section className="checkout-resumen">
      <h2>Resumen de tu encargo</h2>
      <p>{nombreMedio[medio]} · {user.email}</p>
      <ul>{carrito.map((item, i) => (
        <li key={i}>{item.cantidad} × {item.equipo} · {item.equipacion} · Talla {item.talla}</li>
      ))}</ul>
      {habilitado ? (
        <form className="tienda-form" onSubmit={crear}>
          <p><strong>Total {monto(total)} · Inicial mínima {monto(minimo)}</strong></p>
          {medio === "VES" && <p>Tasa aplicada {tasa.toLocaleString("es-VE", { maximumFractionDigits: 8 })} Bs por USD. La inicial se calcula por camiseta.</p>}
          <p className="instrucciones-pago">{pago.instrucciones}</p>
          <label>Nombre completo<input className="form-control" name="nombre" required maxLength={100} autoComplete="name" /></label>
          <label>Teléfono<input className="form-control" name="telefono" type="tel" required maxLength={30} autoComplete="tel" /></label>
          <label>Estado de entrega<input className="form-control" name="estado" required maxLength={80} /></label>
          <label>Ciudad<input className="form-control" name="ciudad" required maxLength={80} /></label>
          <label>Dirección<textarea className="form-control" name="direccion" required maxLength={250} /></label>
          <label>{medio === "VES" ? "Inicial en USD equivalentes para pagar en Bs" : "Inicial en USDT"}
            <input className="form-control" type="number" inputMode="decimal" step="0.01"
              min={minimo / 100} max={total / 100} value={importe} required
              onChange={(event) => setImporte(event.target.value)} />
          </label>
          {valido && <p>Transfiere {monto(inicial)} y adjunta la captura. La tienda revisará el comprobante.</p>}
          <label>Captura del pago
            <input className="form-control" type="file" accept="image/jpeg,image/png,image/webp" required
              onChange={(event) => setCaptura(event.target.files[0] ?? null)} />
          </label>
          <button className="btn btn-dark" disabled={ocupado || !valido || !captura}>
            {ocupado ? "Guardando…" : "Finalizar encargo"}
          </button>
        </form>
      ) : <p role="status">{config === undefined ? "Cargando datos de pago…" : "Este medio aún no está habilitado."}</p>}
      {error && <p role="alert" className="text-danger">{error}</p>}
    </section>
  );
}

export default function Checkout({ tanda }) {
  const [parametros] = useSearchParams();
  const medio = parametros.get("medio");
  const { carrito, vaciarCarrito } = useContext(CartContext);
  return (
    <section className="checkout">
      <h1>Hacer un encargo</h1>
      <AvisoTanda tanda={tanda} />
      {!carrito.length ? <p>Tu carrito está vacío. <Link to="/catalogo">Ver catálogo</Link></p> :
        !tanda || tanda.cerrada ? <p>El checkout abre cuando haya una tanda con fecha de entrega vigente.</p> : (
          <Sesion>{({ user }) => <CrearEncargo key={medio} medio={medio} carrito={carrito} vaciarCarrito={vaciarCarrito} user={user} tanda={tanda} />}</Sesion>
        )}
    </section>
  );
}
