import { useContext } from "react";
import { CartContext } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import { precios } from "../../functions/precios";
import { usd } from "../firebase/tienda";
import "./carrito.css";

function Carrito() {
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

  {carrito.length === 0 ? (
    <p className="carrito-vacio">Tu carrito está vacío.</p>
  ) : (
    <div className="carrito-contenido">
      <section className="productos-carrito">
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
                  {usd(precios.USDT.unitario * producto.cantidad)} por USDT o el equivalente a {usd(precios.VES.unitario * producto.cantidad)} en Bs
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
      </section>

      <div className="carrito-total">
        <h2>Total del carrito</h2>
        <p>{usd(precios.USDT.unitario * unidades)} por USDT</p>
        <p>{usd(precios.VES.unitario * unidades)} equivalentes en Bs</p>

        <button
          className="checkout-button"
          onClick={() => navigate("/checkout")}
        >
          Continuar con el encargo
        </button>

        <button onClick={vaciarCarrito}>
          Vaciar carrito
        </button>
      </div>
    </div>
  )}
</main>
  );
}

export default Carrito;