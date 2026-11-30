import HeroCarousel from "../components/HeroCarousel";
import ProductCard from "../components/ProductCard";
import { Link } from "react-router-dom";

function Home({ productos, aviso }) {
  return (
    <>
      <HeroCarousel />
      {aviso}

      <section className="about-section">
        <h2>Flow de Fútbol</h2>

        <p>
          Encarga tu camiseta favorita con una inicial desde $10. Cancela en $ o en Bs a cualquier hora del día. Envíos gratis por MRW a todo el país y entregas Caracas.
        </p>
      </section>

      <section className="featured-section">
        <h2>Camisas destacadas</h2>

        <div className="featured-products">
          {productos.filter((producto) => producto.esDestacado).map((producto) => (
            <ProductCard
              key={producto.id}
              producto={producto}
            />
          ))}
        </div>

        <Link to="/catalogo" className="catalog-button">
          <span className="boton-avance">Ver catálogo completo</span>
        </Link>
      </section>
    </>
  );
}

export default Home;
