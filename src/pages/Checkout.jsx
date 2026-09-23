import { useContext, useMemo, useState } from "react";
import { CartContext } from "../context/CartContext";
import Swal from "sweetalert2";
import { collection, addDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import "./checkout.css";

export default function Checkout() {
  const { carrito, vaciarCarrito } = useContext(CartContext);
  const [cargando, setCargando] = useState(false);

  const total = useMemo(() => {
    return carrito.reduce(
      (acumulado, producto) => acumulado + producto.precio * producto.cantidad,
      0
    );
  }, [carrito]);

  const iniciarCompra = async () => {
    if (carrito.length === 0) {
      Swal.fire("Carrito vacío", "No tienes productos para comprar", "warning");
      return;
    }

    const resultado = await Swal.fire({
      title: "Datos del comprador",
      html: `
        <input id="nombre" class="swal2-input" placeholder="Nombre completo">
        <input id="email" type="email" class="swal2-input" placeholder="Correo electrónico">
        <input id="telefono" type="tel" class="swal2-input" placeholder="Teléfono">
      `,
      confirmButtonText: "Continuar",
      showCancelButton: true,
      cancelButtonText: "Cancelar",
      preConfirm: () => {
        const nombre = Swal.getPopup().querySelector("#nombre").value.trim();
        const email = Swal.getPopup().querySelector("#email").value.trim();
        const telefono = Swal.getPopup().querySelector("#telefono").value.trim();

        if (!nombre || !email || !telefono) {
          Swal.showValidationMessage("Por favor, completa todos los campos");
          return false;
        }

        return { nombre, email, telefono };
      },
    });

    if (!resultado.isConfirmed) return;

    setCargando(true);

    try {
      const productosFiltrados = carrito.map(
        ({
          id,
          equipo,
          equipacion,
          temporada,
          precio,
          cantidad,
          talla,
          dorsal,
          nombrePersonalizado,
          numeroPersonalizado,
        }) => ({
          id,
          equipo,
          equipacion,
          temporada,
          precio,
          cantidad,
          talla,
          dorsal: dorsal || "Sin dorsal",
          nombrePersonalizado: nombrePersonalizado || "",
          numeroPersonalizado: numeroPersonalizado || "",
        })
      );

      const orden = {
        comprador: resultado.value,
        productos: productosFiltrados,
        total,
        fecha: new Date(),
      };

      const docRef = await addDoc(collection(db, "ordenes"), orden);

      vaciarCarrito();

      await Swal.fire({
        title: "¡Compra exitosa!",
        text: `Tu número de orden es: ${docRef.id}`,
        icon: "success",
        confirmButtonText: "Aceptar",
      });

    } catch (error) {
      console.error("Error al procesar la compra:", error);

      Swal.fire(
        "Error",
        "No se pudo procesar tu pedido. Inténtalo de nuevo.",
        "error"
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="checkout">
      <h1>Finalizar compra</h1>

      {carrito.length === 0 ? (
        <p className="checkout-vacio">
          No hay productos en el carrito.
        </p>
      ) : (
        <section className="checkout-resumen">
          <h2>Resumen de tu pedido</h2>

          <ul className="checkout-productos">
            {carrito.map((producto, index) => (
              <li
                className="checkout-producto"
                key={`${producto.id}-${index}`}
              >
                <div>
                  <p className="checkout-producto-nombre">
                    {producto.equipo}
                  </p>

                  <p className="checkout-producto-detalle">
                    {producto.equipacion} · {producto.temporada}
                  </p>

                  <p className="checkout-producto-detalle">
                    Talla: {producto.talla}
                  </p>

                  <p className="checkout-producto-detalle">
                    Dorsal: {producto.dorsal || "Sin dorsal"}
                  </p>

                  {producto.dorsal === "personalizado" && (
                    <>
                      <p className="checkout-producto-detalle">
                        Nombre: {producto.nombrePersonalizado}
                      </p>

                      <p className="checkout-producto-detalle">
                        Número: {producto.numeroPersonalizado}
                      </p>
                    </>
                  )}
                </div>

                <div className="checkout-producto-detalle">
                  {producto.cantidad} × ${producto.precio} USD
                </div>

                <strong>
                  ${(producto.precio * producto.cantidad).toFixed(2)} USD
                </strong>
              </li>
            ))}
          </ul>

          <div className="checkout-total">
            <h3>Total a pagar: ${total.toFixed(2)} USD</h3>
          </div>

          <button
            className="checkout-button"
            onClick={iniciarCompra}
            disabled={cargando}
          >
            {cargando ? "Procesando..." : "Confirmar y Pagar"}
          </button>
        </section>
      )}
    </main>
  );
}
