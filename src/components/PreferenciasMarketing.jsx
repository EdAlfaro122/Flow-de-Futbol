import { useEffect, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { marketingConsent, setMarketingConsent, trackMeta } from "../metaPixel";

export default function PreferenciasMarketing() {
  const { pathname } = useLocation();
  const [consent, setConsent] = useState(marketingConsent);
  const [editing, setEditing] = useState(false);
  const publicPage = pathname === "/" || pathname === "/catalogo" || pathname.startsWith("/producto/");

  useEffect(() => {
    if (consent === "yes" && publicPage) trackMeta("PageView");
  }, [consent, pathname, publicPage]);

  function choose(value) {
    setMarketingConsent(value);
    setConsent(value);
    setEditing(false);
  }

  if (!publicPage && pathname !== "/condiciones") return null;
  if (consent && !editing) {
    return pathname === "/condiciones" && (
      <button type="button" className="btn btn-outline-dark m-3" onClick={() => setEditing(true)}>
        Cambiar preferencia de marketing
      </button>
    );
  }

  return (
    <aside aria-label="Preferencias de marketing" className="border-top bg-light p-3">
      <p>Con tu permiso, usamos el píxel de Meta para medir cómo funcionan nuestros anuncios. <Link to="/condiciones">Compra y privacidad</Link></p>
      <div className="d-flex flex-wrap gap-2">
        <button type="button" className="btn btn-outline-dark" onClick={() => choose("no")}>Rechazar marketing</button>
        <button type="button" className="btn btn-outline-dark" onClick={() => choose("yes")}>Aceptar marketing</button>
      </div>
    </aside>
  );
}
