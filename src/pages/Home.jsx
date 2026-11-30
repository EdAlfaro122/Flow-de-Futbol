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
          Todas las camisas se venden por encargo. La inicial mínima es el equivalente a $15 USD
          en bolívares por camiseta o 10 USDT por encargo con Binance. Consulta tu saldo y reporta abonos desde Mi cuenta.
          Envíos gratis en toda Venezuela.
        </p>
      </section>

      <section className="featured-section">
        <h2>Camisas destacadas</h2>

        <div className="featured-products">
          {productos.filter((producto) => producto.esDestacado).map((producto) => (
            <ProductCard
              key={producto.id}
              producto={producto}
              preciosResumidos
            />
          ))}
        </div>

        <Link to="/catalogo" className="catalog-button">
          Ver catálogo completo
        </Link>
      </section>
    </>
  );
}

export default Home;
