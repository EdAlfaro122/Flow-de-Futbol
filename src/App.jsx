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
import AvisoTanda from "./components/AvisoTanda";
import { useTanda } from "./firebase/tanda";
import MiCuenta from "./pages/MiCuenta";
import { collection, getDocs } from "firebase/firestore";
import { ordenarCatalogo } from "./productosDestacados";
import { db } from "./firebase/config";

function App() {
  const tanda = useTanda();
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(Boolean(db));
  const [error, setError] = useState(!db);

  useEffect(() => {
    if (!db) return;
    const obtenerProductos = async () => {
      try {
        const consulta = await getDocs(collection(db, "productos"));

        const productosFirestore = consulta.docs.map((doc) => ({
          ...doc.data(),
          idAnterior: doc.data().id,
          id: doc.id,
        }));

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
          <Route path="/" element={<Home productos={productos} aviso={<AvisoTanda tanda={tanda} />} />} />
          <Route path="/catalogo" element={
            cargando ? <p role="status">Cargando productos…</p> :
              error ? <p role="alert">El catálogo está temporalmente fuera de servicio.</p> :
                <><AvisoTanda tanda={tanda} /><ItemListContainer productos={productos} /></>
          } />
          <Route path="/producto/:id" element={
            cargando ? <p role="status">Cargando producto…</p> :
              <ItemDetailContainer productos={productos} />
          } />
          <Route path="/carrito" element={<Carrito tanda={tanda} />} />
          <Route path="/checkout" element={<Checkout tanda={tanda} />} />
          <Route path="/condiciones" element={<Condiciones />} />
          <Route path="/mi-cuenta" element={<MiCuenta />} />
          <Route path="/mi-cuenta/:id" element={<MiCuenta productos={productos} />} />
          <Route path="/gestion" element={<MiCuenta gestion />} />
          <Route path="/gestion/:id" element={<MiCuenta gestion productos={productos} />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}

export default App;
