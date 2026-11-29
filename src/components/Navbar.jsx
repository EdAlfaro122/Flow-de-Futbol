import { useState, useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import CartWidget from "./CartWidget";
import "./Navbar.css";

function Navbar() {
  const [menuAbierto, setMenuAbierto] = useState(false);

  const navbarRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        menuAbierto &&
        navbarRef.current &&
        !navbarRef.current.contains(event.target)
      ) {
        setMenuAbierto(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuAbierto]);

  return (
    <nav className="navbar" ref={navbarRef}>

      <div className="navbar-container">

        <NavLink to="/" className="navbar-logo" aria-label="Flow de Fútbol, inicio" onClick={() => setMenuAbierto(false)}>
          <img src={`${import.meta.env.BASE_URL}images/flow-de-futbol-logo.jpg`} alt="Flow de Fútbol" width="1600" height="320" />
        </NavLink>

        <button type="button" className="menu-button" aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuAbierto} aria-controls="navbar-menu"
          onClick={() => setMenuAbierto(!menuAbierto)}>
          {menuAbierto ? "✕" : "☰"}
        </button>

        <ul id="navbar-menu" className={`navbar-menu ${menuAbierto ? "menu-abierto" : ""}`}>
          <li><NavLink to="/" onClick={() => setMenuAbierto(false)}>Inicio</NavLink></li>
          <li><NavLink to="/catalogo" onClick={() => setMenuAbierto(false)}>Catálogo</NavLink></li>
          <li className="navbar-actions">
            <NavLink to="/mi-cuenta" className="navbar-account" aria-label="Mis pedidos"
              title="Mis pedidos" onClick={() => setMenuAbierto(false)}>
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
                strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2" />
              </svg>
              <span className="navbar-mobile-label">Mis pedidos</span>
            </NavLink>
            <CartWidget onClick={() => setMenuAbierto(false)} />
          </li>
        </ul>

      </div>

    </nav>
  );
}

export default Navbar;
