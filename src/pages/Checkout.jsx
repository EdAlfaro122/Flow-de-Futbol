import { useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CartContext } from "../context/CartContext";
import AvisoTanda from "../components/AvisoTanda";
import Sesion from "../components/Sesion";
import { centavos, llamar, nombreMedio, usd } from "../firebase/tienda";
import { precios } from "../../functions/precios";
import "./checkout.css";

function CrearEncargo({ carrito, vaciarCarrito }) {
  const navigate = useNavigate();
  const [medios, setMedios] = useState(null);
  const [medio, setMedio] = useState("");
  const [importe, setImporte] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const intento = useRef(null);
  const unidades = carrito.reduce((suma, item) => suma + item.cantidad, 0);
  const tarifa = precios[medio] ?? precios.USDT;
  const total = unidades * tarifa.unitario;
  const minimo = tarifa.inicial;
  const formatearImporte = (monto) => medio === "USDT"
    ? `${(monto / 100).toFixed(2)} USDT`
    : `${usd(monto)} equivalentes en Bs`;
  const montoInicial = centavos(importe);
  const importeValido = medio && montoInicial >= minimo && montoInicial <= total;

  useEffect(() => {
    let activo = true;
    llamar("mediosDePago").then((opciones) => {
      if (activo) setMedios(opciones);
    }).catch(() => {
      if (activo) setError("No se pudieron cargar los medios de pago. Recarga para volver a intentar.");
    });
    return () => { activo = false; };
  }, []);

  async function crear(event) {
    event.preventDefault();
    if (!importeValido || ocupado) return;
    const datos = new FormData(event.currentTarget);
    const solicitud = {
      medio, montoInicial, nombre: datos.get("nombre"), telefono: datos.get("telefono"),
      estadoEntrega: datos.get("estado"), ciudad: datos.get("ciudad"), direccion: datos.get("direccion"),
      lineas: carrito.map(({ id, cantidad, talla, dorsal, nombrePersonalizado, numeroPersonalizado }) => ({
        id: String(id), cantidad, talla, dorsal, nombrePersonalizado, numeroPersonalizado,
      })),
    };
    const contenido = JSON.stringify(solicitud);
    if (intento.current?.contenido !== contenido) {
      intento.current = { contenido, clave: crypto.randomUUID() };
    }
    setOcupado(true);
    setError("");
    try {
      const pedido = await llamar("crearPedido", { ...solicitud, clave: intento.current.clave });
      vaciarCarrito();
      navigate(`/mi-cuenta/${pedido.id}`);
    } catch (e) {
      setError(e.message || "No se pudo crear el encargo.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="checkout-resumen">
      <h2>Resumen de tu encargo</h2>
      <ul className="checkout-productos">
        {carrito.map((item, i) => (
          <li className="checkout-producto" key={i}>
            <div>
              <strong>{item.equipo}</strong>
              <p>{item.equipacion} · {item.temporada} · Talla {item.talla}</p>
              <p>{item.dorsal === "personalizado" ? `${item.nombrePersonalizado} · #${item.numeroPersonalizado}` : item.dorsal}</p>
            </div>
            {medio && <span>{item.cantidad} × {formatearImporte(tarifa.unitario)}</span>}
          </li>
        ))}
      </ul>
      {medio ? (
        <p><strong>Total del encargo {formatearImporte(total)}</strong></p>
      ) : (
        <p>Totales por medio de pago: {usd(unidades * precios.USDT.unitario)} por USDT o el equivalente a {usd(unidades * precios.VES.unitario)} en Bs.</p>
      )}
      <p>Inicial por encargo de {usd(precios.VES.inicial)} equivalentes en Bs o {precios.USDT.inicial / 100} USDT por Binance.</p>
      {medios?.length > 0 ? (
        <form className="tienda-form" onSubmit={crear}>
          <label>Nombre completo<input className="form-control" name="nombre" required maxLength={100} autoComplete="name" /></label>
          <label>Teléfono de contacto<input className="form-control" name="telefono" type="tel" required maxLength={30} autoComplete="tel" /></label>
          <label>Estado de entrega<input className="form-control" name="estado" required maxLength={80} autoComplete="address-level1" /></label>
          <label>Ciudad de entrega<input className="form-control" name="ciudad" required maxLength={80} autoComplete="address-level2" /></label>
          <label>Dirección de entrega<textarea className="form-control" name="direccion" required maxLength={250} autoComplete="street-address" /></label>
          <p>Usamos tus datos de contacto y dirección para gestionar y entregar tu encargo.</p>
          <label>Medio de pago
            <select className="form-select" required value={medio} onChange={(event) => {
              setMedio(event.target.value);
              const inicial = precios[event.target.value]?.inicial;
              setImporte(inicial ? (inicial / 100).toFixed(2) : "");
            }}>
              <option value="">Selecciona un medio</option>
              {medios.map((opcion) => <option key={opcion} value={opcion}>{nombreMedio[opcion]}</option>)}
            </select>
          </label>
          {medio && (
            <>
              <label>{medio === "VES" ? "Inicial en USD equivalentes para pagar en Bs" : "Inicial en USDT"}
                <input className="form-control" type="number" inputMode="decimal" step="0.01"
                  min={minimo / 100} max={total / 100} value={importe} required
                  onChange={(event) => setImporte(event.target.value)} />
              </label>
              {total < minimo ? <p>El total del carrito es menor que la inicial de este medio.</p> :
                <p>Mínimo {medio === "VES" ? usd(minimo) + " equivalentes en Bs" : `${minimo / 100} USDT`}. {importeValido && `Saldo después de confirmar la inicial ${formatearImporte(total - montoInicial)}.`}</p>}
            </>
          )}
          <button className="btn btn-dark" disabled={ocupado || !importeValido}>{ocupado ? "Creando…" : "Crear encargo"}</button>
        </form>
      ) : !error && <p role="status">{medios ? "Los medios de pago aún no están habilitados." : "Cargando medios de pago…"}</p>}
      {error && <p role="alert" className="text-danger">{error}</p>}
    </section>
  );
}

export default function Checkout({ tanda }) {
  const { carrito, vaciarCarrito } = useContext(CartContext);
  return (
    <section className="checkout">
      <h1>Hacer un encargo</h1>
      <AvisoTanda tanda={tanda} />
      {tanda?.cerrada ? <Link to="/mi-cuenta">Consultar mis encargos</Link> : carrito.length ? (
        <Sesion>{() => <CrearEncargo carrito={carrito} vaciarCarrito={vaciarCarrito} />}</Sesion>
      ) : <p>Tu carrito está vacío. <Link to="/catalogo">Ver catálogo</Link></p>}
    </section>
  );
}
