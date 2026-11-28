import { useEffect, useState } from "react";
import { CartContext } from "./CartContext";

function leerCarrito() {
  try {
    const guardado = JSON.parse(sessionStorage.getItem("flow-carrito"));
    return Array.isArray(guardado) ? guardado : [];
  } catch {
    return [];
  }
}

function mismaLinea(a, b) {
  return a.id === b.id && a.talla === b.talla && a.dorsal === b.dorsal &&
    a.nombrePersonalizado === b.nombrePersonalizado &&
    a.numeroPersonalizado === b.numeroPersonalizado;
}

export function CartProvider({ children }) {
  const [carrito, setCarrito] = useState(leerCarrito);

  useEffect(() => {
    try {
      sessionStorage.setItem("flow-carrito", JSON.stringify(carrito));
    } catch {
      // El carrito sigue disponible en memoria.
    }
  }, [carrito]);

  function agregarAlCarrito(producto) {
    setCarrito((actual) => {
      const cantidadTotal = actual.reduce((suma, item) =>
        suma + (item.id === producto.id ? item.cantidad : 0), 0);
      if (cantidadTotal + producto.cantidad > producto.stock) return actual;
      if (actual.some((item) => mismaLinea(item, producto))) {
        return actual.map((item) => mismaLinea(item, producto)
          ? { ...item, cantidad: item.cantidad + producto.cantidad } : item);
      }
      return [...actual, producto];
    });
  }

  function eliminarDelCarrito(producto) {
    setCarrito((actual) => actual.filter((item) => !mismaLinea(item, producto)));
  }

  function incrementarCantidad(producto) {
    setCarrito((actual) => {
      const cantidadTotal = actual.reduce((suma, item) =>
        suma + (item.id === producto.id ? item.cantidad : 0), 0);
      if (cantidadTotal >= producto.stock) return actual;
      return actual.map((item) => mismaLinea(item, producto)
        ? { ...item, cantidad: item.cantidad + 1 } : item);
    });
  }

  function decrementarCantidad(producto) {
    setCarrito((actual) => actual.map((item) => mismaLinea(item, producto)
      ? { ...item, cantidad: Math.max(1, item.cantidad - 1) } : item));
  }

  return (
    <CartContext.Provider value={{
      carrito, agregarAlCarrito, eliminarDelCarrito, incrementarCantidad, decrementarCantidad,
      vaciarCarrito: () => setCarrito([]),
    }}>
      {children}
    </CartContext.Provider>
  );
}
