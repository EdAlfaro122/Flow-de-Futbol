import { trackMeta } from "../metaPixel";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useContext, useState } from "react";
import "./ItemDetailContainer.css";
import Sesion from "../components/Sesion";
import PreciosEncargo from "../components/PreciosEncargo";
import { admiteDorsal } from "../../functions/dorsales";
import { admiteMangaLarga, nombreManga } from "../../functions/precios";
import ItemCount from "../components/ItemCount";
import { CartContext } from "../context/CartContext";

const rutaImagen = (ruta) => `${import.meta.env.BASE_URL}${ruta.replace(/^\/+/, "")}`;

function GaleriaCamisa({ producto }) {
  const [seleccion, setSeleccion] = useState(null);
  const adicionales = Array.isArray(producto.imagenes) ? producto.imagenes : [];
  const fotos = [...new Set([producto.imagen, ...adicionales]
    .filter((ruta) => typeof ruta === "string" && ruta.trim())
    .map(rutaImagen))];
  const fotoActual = fotos.includes(seleccion) ? seleccion : fotos[0];
  const descripcion = `Camisa ${producto.equipo}`;

  return (
    <div className="product-detail-gallery">
      <div className="product-detail-image">
        <img src={fotoActual} alt={fotos.length > 1
          ? `${descripcion}, foto ${fotos.indexOf(fotoActual) + 1} de ${fotos.length}`
          : descripcion} />
      </div>
      {fotos.length > 1 && (
        <div className="product-detail-thumbnails" role="group" aria-label="Fotos de la camisa">
          {fotos.map((foto, indice) => (
            <button key={foto} type="button" aria-label={`Ver foto ${indice + 1}`}
              aria-pressed={foto === fotoActual} onClick={() => setSeleccion(foto)}>
              <img src={foto} alt="" width="68" height="68" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ItemDetailContainer({ productos }) {
  const { id } = useParams();
  const ubicacion = useLocation();
  const navigate = useNavigate();
  const pendiente = ubicacion.state?.seleccionCarrito;
  const guardarPendiente = (seleccionCarrito) =>
    navigate(ubicacion.pathname + ubicacion.search, { replace: true, state: { seleccionCarrito } });
  const [dorsalSeleccionado, setDorsalSeleccionado] = useState("Sin dorsal");
  const [tallaSeleccionada, setTallaSeleccionada] = useState("");
  const [mangaSeleccionada, setMangaSeleccionada] = useState("corta");
  const [nombrePersonalizado, setNombrePersonalizado] = useState("");
  const [numeroPersonalizado, setNumeroPersonalizado] = useState("");
  const [productoAgregado, setProductoAgregado] = useState(null);

  const { carrito, sesion, agregarAlCarrito } = useContext(CartContext);

  const producto = productos.find(
    (producto) => producto.id === id
  ) ?? productos.find((producto) => producto.idAnterior != null && String(producto.idAnterior) === id);

  if (!producto) {
    return <p className="error-message">Producto no encontrado.</p>;
  }

  const imagenCamisa = rutaImagen(producto.imagen);
  const permiteMangaLarga = admiteMangaLarga(producto.id);
  const manga = permiteMangaLarga ? mangaSeleccionada : "corta";
  const dorsales = producto.dorsales ?? [];
  const dorsalFijo = producto.dorsalFijo === true;
  const dorsal = dorsalFijo ? dorsales[0]
    : admiteDorsal(producto, dorsalSeleccionado) ? dorsalSeleccionado : "Sin dorsal";
  const agregado = productoAgregado === producto.id;
  const capacidad = Math.max(0, Number(producto.stock ?? 0) - carrito.reduce(
    (suma, item) => suma + (item.id === producto.id ? item.cantidad : 0), 0
  ));

  const handleAgregarAlCarrito = (cantidad) => {
    if (!tallaSeleccionada) {
      alert("Por favor, selecciona una talla antes de agregar al carrito.");
      return;
    }

    if (!admiteDorsal(producto, dorsal)) return;
    if (dorsal === "personalizado" && (!nombrePersonalizado.trim() || !/^\d{1,3}$/.test(numeroPersonalizado.trim()))) {
      alert("Por favor, completa el nombre y número para la personalización.");
      return;
    }

    const nuevoProducto = {
      id: producto.id,
      equipo: producto.equipo,
      equipacion: producto.equipacion,
      temporada: producto.temporada,
      imagen: producto.imagen,
      stock: producto.stock,
      cantidad,
      talla: tallaSeleccionada,
      manga,
      dorsal,
      nombrePersonalizado: dorsal === "personalizado" ? nombrePersonalizado : "",
      numeroPersonalizado: dorsal === "personalizado" ? numeroPersonalizado : "",
    };

    if (!sesion?.verificado) {
      guardarPendiente(nuevoProducto);
      return;
    }
    agregarAlCarrito(nuevoProducto);
    trackMeta("AddToCart");
    setProductoAgregado(producto.id);
  };

  if (pendiente?.id === producto.id) {
    const mangaPendiente = permiteMangaLarga && pendiente.manga === "larga" ? "larga" : "corta";
    const dorsalPendiente = pendiente.dorsal || "Sin dorsal";
    const seleccionValida = admiteDorsal(producto, dorsalPendiente);
    return (
      <main className="checkout">
        <h1>Guarda tu selección</h1>
        <div className="seleccion-camisa">
          <img src={imagenCamisa} alt="" width="80" height="80" />
          <p>{pendiente.cantidad} × {producto.equipo} · Talla {pendiente.talla} · {nombreManga[mangaPendiente]} · {dorsalPendiente}</p>
        </div>
        {!seleccionValida && <p role="alert">Las opciones de dorsal cambiaron. Vuelve a la camiseta para elegir de nuevo.</p>}
        {seleccionValida && sesion && !sesion.user && (
          <p>Crea una cuenta o inicia sesión para añadir tu selección al carrito.</p>
        )}
        {seleccionValida && <Sesion modoInicial="crear">{() => (
          <button type="button" className="btn btn-dark" disabled={capacidad < pendiente.cantidad}
            onClick={() => {
              agregarAlCarrito({ ...pendiente, equipo: producto.equipo, manga: mangaPendiente, dorsal: dorsalPendiente, stock: producto.stock });
              trackMeta("AddToCart");
              setProductoAgregado(producto.id);
              guardarPendiente(null);
            }}>
            <span className="boton-avance">{capacidad < pendiente.cantidad ? "Cantidad no disponible" : "Añadir al carrito"}</span>
          </button>
        )}</Sesion>}
        <button type="button" className="btn btn-outline-dark mt-3" onClick={() => guardarPendiente(null)}>Volver a la camiseta</button>
      </main>
    );
  }

  return (
    <main className="product-detail">
      <GaleriaCamisa key={producto.id} producto={producto} />

      <div className="product-detail-info">
        <div className="product-tags">
          <span className="product-tag">Por encargo</span>
          {producto.retro === true && <span className="product-tag">Retro</span>}
        </div>

        <h1>{producto.equipo}</h1>

        <p className="product-detail-details">
          {producto.equipacion} · {producto.temporada}
        </p>

        {permiteMangaLarga && (
          <div className="jersey-number">
            <label htmlFor="manga-camiseta">Tipo de manga</label>
            <select id="manga-camiseta" value={manga} onChange={(event) => {
              setMangaSeleccionada(event.target.value);
              setProductoAgregado(null);
            }}>
              {Object.entries(nombreManga).map(([valor, nombre]) => (
                <option key={valor} value={valor}>{nombre}</option>
              ))}
            </select>
          </div>
        )}
        <PreciosEncargo className="product-detail-deposit" manga={manga} />
        <p>El pago móvil en Bs viene seleccionado. En el carrito puedes activar el ahorro con Binance Pay en USDT.</p>

        <div className="jersey-number">
          <h3 id="dorsal-titulo">Dorsal</h3>
          <select
            aria-labelledby="dorsal-titulo"
            value={dorsal}
            onChange={(e) => setDorsalSeleccionado(e.target.value)}
          >
            {!dorsalFijo && <option value="Sin dorsal">Sin dorsal</option>}
            {dorsales.map((opcion) => (
              <option key={opcion} value={opcion}>
                {opcion}
              </option>
            ))}
            {!dorsalFijo && <option value="personalizado">Personalizado</option>}
          </select>

          {dorsal === "personalizado" && (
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

        {agregado && (
          <div>
            <p className="success-message" role="status">Camiseta añadida al carrito.</p>
            <div className="d-flex flex-wrap gap-2">
              <Link className="btn btn-dark" to="/carrito"><span className="boton-avance">Ir al carrito</span></Link>
              <Link className="btn btn-outline-dark" to="/catalogo"><span className="boton-avance">Ver más camisas</span></Link>
            </div>
          </div>
        )}
      </div>

      <section className="order-info">
        <h2>¿Cómo funciona tu pedido?</h2>
        <div className="order-steps">
          <div className="order-step"><span>1</span><p>Elige tu camisa, talla y dorsal.</p></div>
          <div className="order-step"><span>2</span><p>Paga tu inicial</p></div>
          <div className="order-step"><span>3</span><p>Gestionamos tu encargo con calidad importada</p></div>
          <div className="order-step"><span>4</span><p>Recibe tu camisa en aprox. 10 días hábiles</p></div>
        </div>
      </section>
    </main>
  );
}

export default ItemDetailContainer;
