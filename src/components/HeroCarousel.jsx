import { useEffect, useRef } from "react";
import { Carousel } from "bootstrap";
import "./HeroCarousel.css";

function HeroCarousel() {
  const element = useRef(null);

  useEffect(() => {
    const nodo = element.current;
    const movimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
    const carousel = new Carousel(nodo, { interval: 3000, pause: false });

    const actualizar = () => {
      if (movimiento.matches || nodo.matches(":hover, :focus-within")) carousel.pause();
      else carousel.cycle();
    };
    const eventos = ["mouseenter", "mouseleave", "focusin", "focusout"];
    let frame;
    const programar = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(actualizar);
    };

    eventos.forEach((evento) => nodo.addEventListener(evento, programar));
    movimiento.addEventListener("change", actualizar);
    actualizar();

    return () => {
      cancelAnimationFrame(frame);
      eventos.forEach((evento) => nodo.removeEventListener(evento, programar));
      movimiento.removeEventListener("change", actualizar);
      carousel.pause();
      carousel.dispose();
    };
  }, []);

  return (
    <div
  id="heroCarousel"
  className="carousel slide"
  ref={element}
>

        <div className="carousel-indicators">
  <button
    type="button"
    data-bs-target="#heroCarousel"
    data-bs-slide-to="0"
    className="active"
    aria-current="true"
    aria-label="Slide 1"
  ></button>

  <button
    type="button"
    data-bs-target="#heroCarousel"
    data-bs-slide-to="1"
    aria-label="Slide 2"
  ></button>

  <button
    type="button"
    data-bs-target="#heroCarousel"
    data-bs-slide-to="2"
    aria-label="Slide 3"
  ></button>
</div>


      <div className="carousel-inner">

        <div className="carousel-item active">
          <img
            src={`${import.meta.env.BASE_URL}images/banner-1.jpg`}
            className="d-block w-100 hero-image"
            alt="Camisa del Real Madrid"
          />
        </div>

        <div className="carousel-item">
          <img
            src={`${import.meta.env.BASE_URL}images/banner-2.jpg`}
            className="d-block w-100 hero-image"
            alt="Camisa del Barcelona"
          />
        </div>

        <div className="carousel-item">
          <img
            src={`${import.meta.env.BASE_URL}images/banner-3.jpg`}
            className="d-block w-100 hero-image"
            alt="Camisa de Argentina"
          />
        </div>

      </div>

    <button
  className="carousel-control-prev"
  type="button"
  data-bs-target="#heroCarousel"
  data-bs-slide="prev"
>
  <span className="carousel-control-prev-icon"></span>
  <span className="visually-hidden">Anterior</span>
</button>

<button
  className="carousel-control-next"
  type="button"
  data-bs-target="#heroCarousel"
  data-bs-slide="next"
>
  <span className="carousel-control-next-icon"></span>
  <span className="visually-hidden">Siguiente</span>
</button>

    </div>
  );
}

export default HeroCarousel;