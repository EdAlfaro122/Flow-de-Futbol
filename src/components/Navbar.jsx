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

        <button
          className="menu-button"
          onClick={() => setMenuAbierto(!menuAbierto)}
        >
          {menuAbierto ? "✕" : "☰"}
        </button>

        <ul className={`navbar-menu ${menuAbierto ? "menu-abierto" : ""}`}>

          <li>
            <NavLink to="/">Inicio</NavLink>
          </li>

          <li>
            <NavLink to="/catalogo">Catálogo</NavLink>
          </li>

          <li>
            <NavLink to="/mi-cuenta" onClick={() => setMenuAbierto(false)}>Mi cuenta</NavLink>
          </li>

          <li>
            <CartWidget />
          </li>

        </ul>

      </div>

    </nav>
  );
}

export default Navbar;