import { useContext, useState } from "react";
import { CartContext } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import { inicialMinima, precios } from "../../functions/precios";
import { usd } from "../firebase/tienda";
import AvisoTanda from "../components/AvisoTanda";
import "./carrito.css";

function Carrito({ tanda }) {
  const [medio, setMedio] = useState("");
  const navigate = useNavigate();

  const {
    carrito,
    incrementarCantidad,
    decrementarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
  } = useContext(CartContext);

  const unidades = carrito.reduce((suma, producto) => suma + producto.cantidad, 0);

  return (
    <main className="carrito">
  <h1>Mi carrito</h1>
  {carrito.length > 0 && <p className="text-center">Todas las camisetas se venden por encargo.</p>}
  <AvisoTanda tanda={tanda} />
  {!tanda && <p>La próxima fecha estimada se anunciará al abrir la tanda.</p>}

  {carrito.length === 0 ? (
    <p className="carrito-vacio">Tu carrito está vacío.</p>
  ) : (
    <div className="carrito-contenido">
      <section className="productos-carrito" aria-label="Camisetas en el carrito">
        {carrito.map((producto, index) => {
          return (
            <article
              className="producto-carrito"
              key={`${producto.id}-${index}`}
            >
              <img
                src={`${import.meta.env.BASE_URL}${producto.imagen.replace(/^\/+/, "")}`}
                alt={`Camisa ${producto.equipo}`}
                width="150"
              />

              <div className="producto-info">
                <h2>{producto.equipo}</h2>

                <p>
                  {producto.equipacion} · {producto.temporada}
                </p>

                <p>Talla: {producto.talla}</p>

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
                  {usd(precios.USDT.unitario * producto.cantidad)} / ${(precios.VES.unitario * producto.cantidad / 100).toFixed(2)} Bs BCV.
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
        <label className="carrito-medio">Método de pago
          <select className="form-select" value={medio} onChange={(event) => setMedio(event.target.value)}>
            <option value="" disabled>Selecciona cómo pagar</option>
            <option value="USDT">USDT (Binance)</option>
            <option value="VES">Pago móvil (Bs)</option>
          </select>
        </label>
        <div className="carrito-importes" aria-live="polite">
          {medio && (
            <>
              <p className="carrito-importe-total"><span>Total</span><strong>{medio === "VES"
                ? `$${(precios.VES.unitario * unidades / 100).toFixed(2)} Bs BCV`
                : `${(precios.USDT.unitario * unidades / 100).toFixed(2)} USDT`}</strong></p>
              <p>{medio === "VES"
                ? `Inicial mínima de $${inicialMinima(medio, unidades) / 100} Bs BCV.`
                : `Inicial mínima de ${inicialMinima(medio, unidades) / 100} USDT.`}</p>
            </>
          )}
        </div>
        <button
          disabled={!medio || !tanda || tanda.cerrada}
          className="checkout-button"
          onClick={() => navigate(`/checkout?medio=${medio}`)}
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
