import { useContext } from "react";
import { CartContext } from "../context/CartContext";
import { Link } from "react-router-dom";

function CartWidget({ onClick }) {
  const { carrito } = useContext(CartContext);

  const totalUnidades = carrito.reduce(
    (total, producto) => total + producto.cantidad,
    0
  );

  return (
    <Link to="/carrito" className="cart-widget" onClick={onClick} aria-label={`Mi carrito, ${totalUnidades} artículos`}>
      <span className="navbar-mobile-label">Carrito</span>
      <span aria-hidden="true">🛒 {totalUnidades}</span>
    </Link>
  );
}

export default CartWidget;
