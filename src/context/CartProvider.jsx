import { useEffect, useState } from "react";
import { onIdTokenChanged } from "firebase/auth";
import { auth } from "../firebase/tienda";
import { CartContext } from "./CartContext";

function leerCarrito(uid) {
  if (!uid) return [];
  try {
    const guardado = JSON.parse(localStorage.getItem(`flow-carrito:${uid}`) ?? sessionStorage.getItem("flow-carrito"));
    return Array.isArray(guardado) ? guardado : [];
  } catch {
    return [];
  }
}

function mismaLinea(a, b) {
  return a.id === b.id && a.talla === b.talla && a.dorsal === b.dorsal &&
    (a.manga ?? "corta") === (b.manga ?? "corta") &&
    a.nombrePersonalizado === b.nombrePersonalizado &&
    a.numeroPersonalizado === b.numeroPersonalizado;
}

export function CartProvider({ children }) {
  const [sesion, setSesion] = useState(null);

  useEffect(() => {
    if (!auth) return;
    let activo = true;
    const cancelar = onIdTokenChanged(auth, async (user) => {
      const token = await user?.getIdTokenResult().catch(() => null);
      if (activo && auth.currentUser === user) {
        setSesion({ user, verificado: token?.claims.email_verified === true, admin: token?.claims.admin === true });
      }
    });
    return () => { activo = false; cancelar(); };
  }, []);

  const uid = sesion?.verificado ? sesion.user.uid : null;
  const [cuenta, setCuenta] = useState({ uid: null, carrito: [] });
  if (cuenta.uid !== uid) setCuenta({ uid, carrito: leerCarrito(uid) });
  const carrito = cuenta.carrito;
  const setCarrito = (actualizar) => {
    if (!uid) return;
    setCuenta((actual) => actual.uid === uid ? {
      uid, carrito: typeof actualizar === "function" ? actualizar(actual.carrito) : actualizar,
    } : actual);
  };

  useEffect(() => {
    if (!cuenta.uid) return;
    try {
      localStorage.setItem(`flow-carrito:${cuenta.uid}`, JSON.stringify(cuenta.carrito));
      sessionStorage.removeItem("flow-carrito");
    } catch {
      // El carrito sigue disponible en memoria.
    }
  }, [cuenta]);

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
      carrito, sesion, agregarAlCarrito, eliminarDelCarrito, incrementarCantidad, decrementarCantidad,
      vaciarCarrito: () => setCarrito([]),
    }}>
      {children}
    </CartContext.Provider>
  );
}
