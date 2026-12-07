import PreferenciasMarketing from "./components/PreferenciasMarketing";
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import ItemListContainer from "./pages/ItemListContainer";
import Carrito from "./pages/Carrito";
import { useEffect, useState } from "react";
import Footer from "./components/Footer";
import ItemDetailContainer from "./pages/ItemDetailContainer";
import Checkout from "./pages/Checkout";
import Condiciones from "./pages/Condiciones";
import MiCuenta from "./pages/MiCuenta";
import { collection, getDocs } from "firebase/firestore";
import { ordenarCatalogo } from "./productosDestacados";
import { db } from "./firebase/config";

function App() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(Boolean(db));
  const [error, setError] = useState(!db);

  useEffect(() => {
    if (!db) return;
    const obtenerProductos = async () => {
      try {
        const consulta = await getDocs(collection(db, "productos"));

        const productosFirestore = consulta.docs
          .map((doc) => {
            const datos = doc.data();
            return { ...datos, idAnterior: datos.id, id: doc.id };
          })
          .filter((producto) => producto.archivado !== true);

        setProductos(ordenarCatalogo(productosFirestore));
      } catch (error) {
        console.error("Error al obtener productos:", error);
        setError(true);
      } finally {
        setCargando(false);
      }
    };

    obtenerProductos();
  }, []);

  return (
    <div className="app">
      <Navbar />

      <main className="app-content">
        <Routes>
          <Route path="/" element={<Home productos={productos} />} />
          <Route path="/catalogo" element={
            cargando ? <p role="status">Cargando productos…</p> :
              error ? <p role="alert">El catálogo está temporalmente fuera de servicio.</p> :
                <ItemListContainer productos={productos} />
          } />
          <Route path="/producto/:id" element={
            cargando ? <p role="status">Cargando producto…</p> :
              <ItemDetailContainer productos={productos} />
          } />
          <Route path="/carrito" element={<Carrito productos={productos} />} />
          <Route path="/checkout" element={
            cargando ? <p role="status">Comprobando disponibilidad del carrito…</p> :
              error ? <p role="alert">No se pudo comprobar la disponibilidad del carrito. Recarga la página para intentarlo de nuevo.</p> :
                <Checkout productos={productos} />
          } />
          <Route path="/condiciones" element={<Condiciones />} />
          <Route path="/mi-cuenta" element={<MiCuenta />} />
          <Route path="/mi-cuenta/:id" element={<MiCuenta productos={productos} />} />
          <Route path="/gestion" element={<MiCuenta gestion />} />
          <Route path="/gestion/:id" element={<MiCuenta gestion productos={productos} />} />
        </Routes>
      </main>

      <PreferenciasMarketing />
      <Footer />
    </div>
  );
}

export default App;
