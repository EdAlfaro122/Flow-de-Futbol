import "./ProductCard.css";
import { Link } from "react-router-dom";
import { precios } from "../../functions/precios";

function ProductCard({ producto, mostrarDestacado = false }) {
  return (
    <article className="product-card">

      <Link to={`/producto/${producto.id}`} className="product-image">
        <img
          src={`${import.meta.env.BASE_URL}${producto.imagen.replace(/^\/+/, "")}`}
          alt={`Camisa ${producto.equipo}`}
        />
      </Link>

      <div className="product-info">

        <div className="product-tags">
          <span className="product-tag">Por encargo</span>
          {producto.retro === true && <span className="product-tag">Retro</span>}
          {mostrarDestacado && producto.esDestacado && (
            <span className="product-tag product-tag-destacado">Las más pedidas</span>
          )}
        </div>

        <h2>{producto.equipo}</h2>

        <p className="product-details">
          {producto.equipacion} · {producto.temporada}
        </p>

        <div className="product-deposit">
          <div><strong>USD:</strong> ${precios.USDT.unitario / 100} USD · <span>Inicial: ${precios.USDT.inicial / 100}.</span></div>
          <div><strong>BS:</strong> ${precios.VES.unitario / 100} Bs BCV · <span>Inicial: ${precios.VES.inicial / 100}.</span></div>
        </div>

        <Link
          to={`/producto/${producto.id}`}
          className="product-button"
        >
          <span className="boton-avance">Encargar</span>
        </Link>

      </div>

    </article>
  );
}

export default ProductCard;
