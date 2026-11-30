import "./Footer.css";
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="footer">
      <p>Todos los derechos reservados © 2026 Flow de Fútbol</p>
      <p><Link to="/condiciones" className="btn btn-sm btn-outline-light">Compra y privacidad</Link></p>

      <div className="footer-socials">
  <a href="https://www.instagram.com/ffutbol_prime/" target="_blank" rel="noopener noreferrer">
    <img src={`${import.meta.env.BASE_URL}images/instagram-logo.webp`} alt="Instagram" />
  </a>

  <a href="https://www.tiktok.com/@flowdefutbol?_r=1&_t=ZS-99Qjlt7JmXQ" target="_blank" rel="noopener noreferrer">
    <img src={`${import.meta.env.BASE_URL}images/tiktok-logo.png`} alt="TikTok" />
  </a>

  <a href="https://wa.link/1d4u25" target="_blank" rel="noopener noreferrer">
    <img src={`${import.meta.env.BASE_URL}images/whatsapp-logo.png`} alt="WhatsApp" />
  </a>
</div>
    </footer>
  );
}

export default Footer;
