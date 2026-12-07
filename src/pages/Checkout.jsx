import { useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";
import { CartContext } from "../context/CartContext";
import Sesion from "../components/Sesion";
import { db } from "../firebase/config";
import { prepararComprobante, referenciaPedido, guardarPedido } from "../firebase/pedidosSpark";
import { centavos, metodosEntrega, nombreMedio, usd } from "../firebase/tienda";
import { admiteDorsal } from "../../functions/dorsales";
import { descuentoNavidad, inicialMinima, nombreManga, precioCamiseta, precios, subtotalCarrito } from "../../functions/precios";
import "./checkout.css";

function CrearEncargo({ carrito, vaciarCarrito, user, medio, codigo }) {
  const navigate = useNavigate();
  const tarifa = Object.hasOwn(precios, medio) ? precios[medio] : null;
  const [config, setConfig] = useState(undefined);
  const unidades = carrito.reduce((suma, item) => suma + item.cantidad, 0);
  const minimo = tarifa ? inicialMinima(medio, unidades) : 0;
  const [importe, setImporte] = useState(minimo ? (minimo / 100).toFixed(2) : "");
  const [metodoEntrega, setMetodoEntrega] = useState("");
  const [otraAgencia, setOtraAgencia] = useState(false);
  const [captura, setCaptura] = useState(null);
  const [validacionVisible, setValidacionVisible] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const intento = useRef(null);
  const envio = useRef(false);

  useEffect(() => onSnapshot(doc(db, "configuracionPublica", "pagos"), (snap) => {
    setConfig(snap.data() ?? null);
  }, () => setConfig(null)), []);

  if (!tarifa) return <p><Link to="/carrito" className="btn btn-sm btn-outline-dark">Elige el medio de pago en el carrito</Link></p>;
  const descuento = descuentoNavidad(codigo);
  if (codigo && !descuento) {
    return <p>El código ya no está disponible. Si ya pagaste, contáctanos antes de reintentar. <Link to="/carrito">Volver al carrito</Link></p>;
  }
  const pago = config?.[medio];
  const tasa = medio === "VES" ? pago?.tasaBsPorUsd : 1;
  const habilitado = pago?.activo === true && pago.instrucciones?.trim() &&
    Number.isFinite(tasa) && tasa > 0 && tasa <= 1e7;
  const subtotal = subtotalCarrito(medio, carrito);
  const total = subtotal - descuento;
  const inicial = centavos(importe);
  const valido = inicial >= minimo && inicial <= total;
  const formato = (cent) => (cent / 100).toLocaleString("es-VE", {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  const monto = (cent) => `${formato(Math.round(cent * tasa))} ${medio === "VES" ? "Bs" : "USDT"}`;
  const monedaInicial = medio === "VES" ? "USD equivalentes" : "USDT";
  const ayudaInicial = `Selecciona una inicial de al menos ${formato(minimo)} ${monedaInicial}.`;

  async function crear(event) {
    event.preventDefault();
    if (codigo && !descuentoNavidad(codigo)) {
      setError("La promoción venció. Vuelve al carrito para revisar el total.");
      return;
    }
    const formulario = event.currentTarget;
    setValidacionVisible(true);
    for (const campo of formulario.querySelectorAll('input[required]:not([type="file"]):not([type="number"])')) {
      campo.setCustomValidity(campo.value && !campo.value.trim() ? "Completa este campo." : "");
    }
    if (!formulario.reportValidity()) {
      setError("Revisa los campos marcados en rojo para finalizar el encargo.");
      return;
    }
    if (envio.current || !valido || !Object.hasOwn(metodosEntrega, metodoEntrega) ||
      !captura || !habilitado) return;
    const datos = new FormData(formulario);
    const campo = (nombre) => datos.get(nombre)?.trim() ?? "";
    const entrega = metodoEntrega === "mrw" ? {
      metodo: otraAgencia ? "otraAgencia" : "mrw",
      cedula: campo("cedula"), ciudad: campo("ciudad"),
      agencia: otraAgencia ? campo("agencia") : "MRW",
      direccion: campo("direccionAgencia"),
    } : { metodo: metodoEntrega };
    if (![campo("nombre"), campo("telefono"), ...Object.values(entrega)].every(Boolean)) {
      setError("Completa todos los datos de entrega.");
      return;
    }
    const pedido = {
      uid: user.uid, medio, total, unidades, inicial: minimo, montoInicial: inicial,
      abonado: 0, estado: "Inicial en revisión", flujo: "spark", correoPendiente: true,
      ...(descuento && { codigoDescuento: codigo }),
      tasa,
      comprador: { email: user.email, nombre: campo("nombre"), telefono: campo("telefono") },
      entrega,
      productos: carrito.map(({ id, equipo, equipacion, temporada, talla, dorsal, manga = "corta", cantidad, imagen, nombrePersonalizado, numeroPersonalizado }) => ({
        id: String(id), equipo, equipacion: equipacion ?? "", temporada: temporada ?? "", talla, dorsal, manga,
        cantidad, ...(imagen && { imagen }), precio: precioCamiseta(medio, manga), nombrePersonalizado: nombrePersonalizado ?? "",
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
      setError(codigo && !descuentoNavidad(codigo)
        ? "La promoción venció. Si ya pagaste, contáctanos antes de reintentar."
        : "No pudimos registrar tu encargo. Comprueba que la captura sea legible y vuelve a intentar.");
    } finally {
      envio.current = false;
      setOcupado(false);
    }
  }

  return (
    <section className="checkout-resumen">
      <h2>Resumen de tu encargo</h2>
      <p>{nombreMedio[medio]} · {user.email}</p>
      <p>Fecha de entrega por confirmar.</p>
      {medio === "USDT" && (
        <p>Ahorras el equivalente a {usd(subtotalCarrito("VES", carrito) - subtotal)} frente al precio en Bs.</p>
      )}
      <ul className="pedido-productos checkout-productos">{carrito.map((item, i) => (
        <li key={i}>
          {item.imagen && (
            <img src={`${import.meta.env.BASE_URL}${item.imagen.replace(/^\/+/, "")}`}
              alt="" width="80" height="80" />
          )}
          <span>{item.cantidad} × {item.equipo} · {item.equipacion} · Talla {item.talla} · {nombreManga[item.manga ?? "corta"]}</span>
        </li>
      ))}</ul>
      {habilitado ? (
        <form className={`tienda-form${validacionVisible ? " was-validated" : ""}`} noValidate
          onSubmit={crear} onInput={(event) => {
            const campo = event.target;
            if (campo.validity?.customError) {
              campo.setCustomValidity(campo.value.trim() ? "" : "Completa este campo.");
            }
          }}>
          <label>Método de entrega
            <select className="form-select" name="metodoEntrega" value={metodoEntrega} required
              onChange={(event) => setMetodoEntrega(event.target.value)}>
              <option value="" disabled>Selecciona un método</option>
              {Object.entries(metodosEntrega).map(([valor, nombre]) => (
                <option key={valor} value={valor}>{nombre}</option>
              ))}
            </select>
          </label>
          {metodoEntrega && (
            <fieldset className="d-grid gap-2">
              <legend>{metodoEntrega === "mrw" ? "Datos de envío" : "Datos de retiro"}</legend>
              <label>Nombre y Apellido<input className="form-control" name="nombre" required maxLength={100} autoComplete="name" /></label>
              {metodoEntrega === "mrw" && (
                <label>Cédula<input className="form-control" name="cedula" required maxLength={25} /></label>
              )}
              <label>Teléfono<input className="form-control" name="telefono" type="tel" required maxLength={30} autoComplete="tel" /></label>
              {metodoEntrega === "mrw" && (
                <>
                  <label>Ciudad<input className="form-control" name="ciudad" required maxLength={80} autoComplete="address-level2" /></label>
                  <label className="d-flex align-items-start gap-2">
                    <input className="form-check-input" type="checkbox" checked={otraAgencia}
                      onChange={(event) => setOtraAgencia(event.target.checked)} />
                    Prefiero otra agencia de envío (no aplica envío gratis)
                  </label>
                  {otraAgencia ? (
                    <>
                      <label>Empresa de envío<input className="form-control" name="agencia" required maxLength={80} /></label>
                      <p>Coordinaremos contigo el costo del envío.</p>
                    </>
                  ) : <p>Empresa de envío: MRW</p>}
                  <label>{otraAgencia ? "Dirección de la agencia" : "Dirección del MRW más cercano"}
                    <input className="form-control" name="direccionAgencia" required maxLength={250} />
                  </label>
                </>
              )}
            </fieldset>
          )}
          <section className="checkout-datos-pago" aria-labelledby="checkout-titulo-pago">
            <h3 id="checkout-titulo-pago">{medio === "VES" ? "Datos de pago móvil" : "Datos de Binance Pay"}</h3>
            {descuento > 0 && <p>Descuento navideño aplicado · −{monto(descuento)}</p>}
            <p><strong>Total {monto(total)} · Inicial mínima {monto(minimo)}</strong></p>
            {medio === "VES" && <p>Tasa aplicada {tasa.toLocaleString("es-VE", { maximumFractionDigits: 8 })} Bs por USD. La inicial se calcula por camiseta.</p>}
            <p className="instrucciones-pago">{pago.instrucciones}</p>
          </section>
          <label>{medio === "VES" ? "Inicial en USD equivalentes para pagar en Bs" : "Inicial en USDT"}
            <input className="form-control" type="number" inputMode="decimal" step="0.01"
              min={minimo / 100} max={total / 100} value={importe} required
              aria-describedby="checkout-inicial-ayuda" aria-invalid={!valido}
              onChange={(event) => setImporte(event.target.value)} />
          </label>
          <p id="checkout-inicial-ayuda" aria-live="polite" className={valido ? undefined : "text-danger"}>
            {inicial > total ? `La inicial no puede superar ${formato(total)} ${monedaInicial}.` : ayudaInicial}
          </p>
          {valido && <p><strong>Transfiere {monto(inicial)} y adjunta la captura.</strong> Revisaremos tu comprobante.</p>}
          <label>Captura del pago
            <input className="form-control" type="file" accept="image/jpeg,image/png,image/webp" required
              onChange={(event) => setCaptura(event.target.files[0] ?? null)} />
          </label>
          <button className="btn btn-dark" disabled={ocupado}>
            <span className="boton-avance">{ocupado ? "Guardando…" : "Finalizar encargo"}</span>
          </button>
        </form>
      ) : <p role="status">{config === undefined ? "Cargando datos de pago…" : "Este medio aún no está habilitado."}</p>}
      {error && <p role="alert" className="text-danger">{error}</p>}
    </section>
  );
}

export default function Checkout({ productos }) {
  const [parametros] = useSearchParams();
  const medio = parametros.get("medio") ?? "VES";
  const codigo = parametros.get("codigo");
  const { carrito, vaciarCarrito } = useContext(CartContext);
  const lineas = carrito.map(item => {
    const idCarrito = String(item.id);
    const producto = productos.find(({ id, idAnterior }) =>
      id === idCarrito || (idAnterior != null && String(idAnterior) === idCarrito));
    const dorsal = item.dorsal || "Sin dorsal";
    if (!producto || !admiteDorsal(producto, dorsal)) return null;
    return {
      ...item, dorsal, id: producto.id, equipo: producto.equipo,
      equipacion: producto.equipacion, temporada: producto.temporada,
    };
  });
  const actualizarCarrito = lineas.includes(null);
  return (
    <section className="checkout">
      <h1>Hacer un encargo</h1>
      <p className="text-center"><Link to="/condiciones" className="btn btn-sm btn-outline-dark">Consulta las condiciones de compra y privacidad antes de pagar</Link></p>
      {!carrito.length ? (
        <p>Tu carrito está vacío. <Link to="/catalogo" className="btn btn-sm btn-outline-dark">Ver catálogo</Link></p>
      ) : actualizarCarrito ? (
        <p role="alert">Hay camisetas o dorsales en tu carrito que ya no están disponibles. <Link to="/carrito">Vuelve al carrito</Link> para quitar esas selecciones y elige de nuevo en el catálogo.</p>
      ) : (
        <Sesion>{({ user }) => <CrearEncargo key={medio} medio={medio} codigo={codigo} carrito={lineas} vaciarCarrito={vaciarCarrito} user={user} />}</Sesion>
      )}
    </section>
  );
}
