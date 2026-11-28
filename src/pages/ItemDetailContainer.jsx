import { useParams } from "react-router-dom";
import { useContext, useState } from "react";
import "./ItemDetailContainer.css";
import PreciosEncargo from "../components/PreciosEncargo";
import { precios } from "../../functions/precios";
import ItemCount from "../components/ItemCount";
import { CartContext } from "../context/CartContext";

function ItemDetailContainer({ productos }) {
  const { id } = useParams();
  const [dorsalSeleccionado, setDorsalSeleccionado] = useState("");
  const [tallaSeleccionada, setTallaSeleccionada] = useState("");
  const [nombrePersonalizado, setNombrePersonalizado] = useState("");
  const [numeroPersonalizado, setNumeroPersonalizado] = useState("");
  const [agregado, setAgregado] = useState(false);

  const { carrito, agregarAlCarrito } = useContext(CartContext);

  const producto = productos.find(
    (producto) => producto.id === id
  ) ?? productos.find((producto) => producto.idAnterior != null && String(producto.idAnterior) === id);

  if (!producto) {
    return <p className="error-message">Producto no encontrado.</p>;
  }

  const capacidad = Math.max(0, Number(producto.stock ?? 0) - carrito.reduce(
    (suma, item) => suma + (item.id === producto.id ? item.cantidad : 0), 0
  ));

  const handleAgregarAlCarrito = (cantidad) => {
    if (!tallaSeleccionada) {
      alert("Por favor, selecciona una talla antes de agregar al carrito.");
      return;
    }

    if (dorsalSeleccionado === "personalizado" && (!nombrePersonalizado.trim() || !/^\d{1,3}$/.test(numeroPersonalizado.trim()))) {
      alert("Por favor, completa el nombre y número para la personalización.");
      return;
    }

    const nuevoProducto = {
  id: producto.id,
  equipo: producto.equipo,
  equipacion: producto.equipacion,
  temporada: producto.temporada,
  precio: precios.USDT.unitario / 100,
  moneda: producto.moneda,
  imagen: producto.imagen,
  stock: producto.stock,
  cantidad: cantidad,
  talla: tallaSeleccionada,
  dorsal:
    dorsalSeleccionado === "personalizado"
      ? "personalizado"
      : dorsalSeleccionado || "Sin dorsal",
  nombrePersonalizado:
    dorsalSeleccionado === "personalizado"
      ? nombrePersonalizado
      : "",
  numeroPersonalizado:
    dorsalSeleccionado === "personalizado"
      ? numeroPersonalizado
      : "",
};

    agregarAlCarrito(nuevoProducto);
    setAgregado(true);
  };

  return (
    <main className="product-detail">
      <div className="product-detail-image">
        <img
          src={`${import.meta.env.BASE_URL}${producto.imagen.replace(/^\/+/, "")}`}
          alt={`Camisa ${producto.equipo}`}
        />
      </div>

      <div className="product-detail-info">
        <span className="product-tag">Por encargo</span>

        <h1>{producto.equipo}</h1>

        <p className="product-detail-details">
          {producto.equipacion} · {producto.temporada}
        </p>

        <PreciosEncargo className="product-detail-deposit" />
        <p>La inicial mínima aplica al encargo completo. Elige el medio de pago al confirmar el pedido.</p>

        <div className="jersey-number">
          <h3>Dorsal</h3>
          <select
            value={dorsalSeleccionado}
            onChange={(e) => setDorsalSeleccionado(e.target.value)}
          >
            <option value="">Sin dorsal</option>
            {producto.dorsales?.map((dorsal) => (
              <option key={dorsal} value={dorsal}>
                {dorsal}
              </option>
            ))}
            <option value="personalizado">Personalizado</option>
          </select>

          {dorsalSeleccionado === "personalizado" && (
            <div className="custom-number">
              <label htmlFor="custom-name">Nombre</label>
              <input
                id="custom-name"
                type="text"
                maxLength={50}
                placeholder="Escribe el nombre"
                value={nombrePersonalizado}
                onChange={(e) => setNombrePersonalizado(e.target.value)}
              />

              <label htmlFor="custom-number">Número</label>
              <input
                id="custom-number"
                type="text"
                inputMode="numeric"
                maxLength={3}
                placeholder="Ej: 10"
                value={numeroPersonalizado}
                onChange={(e) => setNumeroPersonalizado(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="jersey-sizes">
          <h3>Talla</h3>
          <div className="size-options">
            {producto.tallas?.map((talla) => (
              <button
                key={talla}
                type="button"
                className={tallaSeleccionada === talla ? "selected" : ""}
                onClick={() => setTallaSeleccionada(talla)}
              >
                {talla}
              </button>
            ))}
          </div>
        </div>

        {capacidad > 0 && !agregado && (
          <ItemCount
            stock={capacidad}
            onAdd={handleAgregarAlCarrito}
          />
        )}

        {capacidad === 0 && !agregado && (
          <button type="button" disabled className="reserve-button">
            {producto.stock > 0 ? "Cantidad máxima en el carrito" : "No disponible por encargo"}
          </button>
        )}

        {agregado && <p className="success-message">Producto agregado al carrito.</p>}
      </div>

      <section className="order-info">
        <h2>¿Cómo funciona tu pedido?</h2>
        <div className="order-steps">
          <div className="order-step"><span>1</span><p>Elige tu camisa, talla y dorsal.</p></div>
          <div className="order-step"><span>2</span><p>Paga tu inicial</p></div>
          <div className="order-step"><span>3</span><p>Gestionamos tu encargo</p></div>
          <div className="order-step"><span>4</span><p>Recibe tu camisa</p></div>
        </div>
      </section>
    </main>
  );
}

export default ItemDetailContainer;