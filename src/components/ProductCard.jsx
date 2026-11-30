import "./ProductCard.css";
import PreciosEncargo from "./PreciosEncargo";
import { Link } from "react-router-dom";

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
          {mostrarDestacado && producto.esDestacado && (
            <span className="product-tag product-tag-destacado">Las más pedidas</span>
          )}
        </div>

        <h2>{producto.equipo}</h2>

        <p className="product-details">
          {producto.equipacion} · {producto.temporada}
        </p>

        <PreciosEncargo className="product-deposit" />

        <Link
          to={`/producto/${producto.id}`}
          className="product-button"
        >
          Encargar
        </Link>

      </div>

    </article>
  );
}

export default ProductCard;
