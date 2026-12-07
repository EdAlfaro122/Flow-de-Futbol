import { trackMeta } from "../metaPixel";
import { useContext, useState } from "react";
import { CartContext } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import { descuentoNavidad, inicialMinima, nombreManga, precioCamiseta, promocionNavidad, subtotalCarrito } from "../../functions/precios";
import { usd } from "../firebase/tienda";
import "./carrito.css";

function Carrito({ productos }) {
  const [medio, setMedio] = useState("VES");
  const [codigo, setCodigo] = useState("");
  const [codigoAplicado, setCodigoAplicado] = useState("");
  const [mensajeCodigo, setMensajeCodigo] = useState("");
  const navigate = useNavigate();

  const {
    carrito,
    incrementarCantidad,
    decrementarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
  } = useContext(CartContext);

  const unidades = carrito.reduce((suma, producto) => suma + producto.cantidad, 0);
  const descuento = descuentoNavidad(codigoAplicado);
  const subtotalBs = subtotalCarrito("VES", carrito);
  const subtotalUsdt = subtotalCarrito("USDT", carrito);
  const total = (medio === "USDT" ? subtotalUsdt : subtotalBs) - descuento;
  const ahorro = subtotalBs - subtotalUsdt;

  function aplicarCodigo(event) {
    event.preventDefault();
    const normalizado = codigo.trim().toUpperCase();
    const valido = descuentoNavidad(normalizado) > 0;
    setCodigoAplicado(valido ? normalizado : "");
    setMensajeCodigo(valido ? "Descuento navideño aplicado." : "El código no es válido o ya venció.");
  }

  function irAPagar() {
    if (codigoAplicado && !descuentoNavidad(codigoAplicado)) {
      setCodigoAplicado("");
      setMensajeCodigo("La promoción venció. Revisa el total antes de continuar.");
      return;
    }
    const parametros = new URLSearchParams({ medio });
    if (codigoAplicado) parametros.set("codigo", codigoAplicado);
    trackMeta("InitiateCheckout");
    navigate(`/checkout?${parametros}`);
  }

  return (
    <main className="carrito">
  <h1>Mi carrito</h1>
  {carrito.length > 0 && <p className="text-center">Todas las camisetas se venden por encargo.</p>}

  {carrito.length === 0 ? (
    <p className="carrito-vacio">Tu carrito está vacío.</p>
  ) : (
    <div className="carrito-contenido">
      <section className="productos-carrito" aria-label="Camisetas en el carrito">
        {carrito.map((producto, index) => {
          const ficha = productos.find(({ id }) => id === producto.id);
          const equipo = ficha?.equipo ?? producto.equipo;
          const subtotal = precioCamiseta(medio, producto.manga) * producto.cantidad;
          return (
            <article
              className="producto-carrito"
              key={`${producto.id}-${index}`}
            >
              <img
                src={`${import.meta.env.BASE_URL}${producto.imagen.replace(/^\/+/, "")}`}
                alt={`Camisa ${equipo}`}
                width="150"
              />

              <div className="producto-info">
                <h2>{equipo}</h2>

                <p>
                  {ficha?.equipacion ?? producto.equipacion} · {ficha?.temporada ?? producto.temporada}
                </p>

                <p>Talla {producto.talla} · {nombreManga[producto.manga ?? "corta"]}</p>

                <p>
                  Dorsal: {producto.dorsal || "Sin dorsal"}
                </p>

                {producto.dorsal === "personalizado" && (
                  <>
                    <p>Nombre: {producto.nombrePersonalizado}</p>
                    <p>Número: {producto.numeroPersonalizado}</p>
                  </>
                )}

                <div className="cantidad-control">
                <button
                  onClick={() =>
                    decrementarCantidad(producto)
                  }
                >
                  -
                </button>

                <span>{producto.cantidad}</span>

                <button
                  onClick={() =>
                    incrementarCantidad(producto)
                  }
                >
                  +
                </button>
              </div>

                <p className="producto-subtotal">
                  {medio === "USDT" ? `${(subtotal / 100).toFixed(2)} USDT` : `${usd(subtotal)} equivalentes en Bs a tasa BCV`}
                </p>

                <button
                  onClick={() =>
                    eliminarDelCarrito(producto)
                  }
                >
                  Eliminar
                </button>

              </div>
            </article>
          );
        })}
        <button type="button" className="btn btn-outline-dark align-self-start" onClick={vaciarCarrito}>
          Vaciar carrito
        </button>
      </section>

      <aside className="carrito-total" aria-labelledby="carrito-resumen">
        <h2 id="carrito-resumen">Resumen del pedido</h2>
        <div className="carrito-medio">
          <p className="mb-0"><strong>{medio === "VES" ? "Pago móvil en Bs" : "Binance Pay en USDT"}</strong></p>
          <label className="d-flex align-items-start gap-2">
            <input type="checkbox" className="form-check-input" checked={medio === "USDT"}
              onChange={(event) => setMedio(event.target.checked ? "USDT" : "VES")} />
            <span>Quiero ahorrar el equivalente a {usd(ahorro)} pagando en USDT por Binance Pay</span>
          </label>
        </div>
        {(descuentoNavidad(promocionNavidad.codigo) > 0 || codigoAplicado || mensajeCodigo) && (
          <form className="carrito-codigo" onSubmit={aplicarCodigo}>
            <label htmlFor="carrito-codigo">Código de descuento</label>
            <input id="carrito-codigo" className="form-control" value={codigo} maxLength={24}
              autoComplete="off" onChange={(event) => {
                setCodigo(event.target.value);
                setCodigoAplicado("");
                setMensajeCodigo("");
              }} />
            <button type="submit" className="btn btn-outline-dark btn-sm" disabled={!codigo.trim()}>
              Aplicar código
            </button>
            {mensajeCodigo && <p role="status" className="mb-0">{mensajeCodigo}</p>}
          </form>
        )}
        <div className="carrito-importes" aria-live="polite">
          {medio === "USDT" && <p>Ahorro frente al precio en Bs · {usd(ahorro)}</p>}
          {descuento > 0 && <p>Descuento {medio === "VES" ? "−$10.00 Bs BCV" : "−10.00 USDT"}</p>}
          <p className="carrito-importe-total"><span>Total</span><strong>{medio === "VES"
            ? `$${(total / 100).toFixed(2)} Bs BCV`
            : `${(total / 100).toFixed(2)} USDT`}</strong></p>
          <p>{medio === "VES"
            ? `Inicial mínima de $${inicialMinima(medio, unidades) / 100} Bs BCV.`
            : `Inicial mínima de ${inicialMinima(medio, unidades) / 100} USDT.`}</p>
        </div>
        <button
          className="checkout-button"
          onClick={irAPagar}
        >
          <span className="boton-avance">Ir a pagar</span>
        </button>
      </aside>
    </div>
  )}
</main>
  );
}

export default Carrito;
