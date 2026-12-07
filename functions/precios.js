export const precios = {
  USDT: { unitario: 3500, inicial: 1000 },
  VES: { unitario: 4500, inicial: 1500 },
};

// Mantén estos modelos sincronizados con firestore.rules.
const modelosMangaLarga = new Set([
  "0EFD5xu1HjthUd1X4WgP",
  "camisa-barca-2006-img-2570-jpg",
  "camisa-especial-kroos-1",
  "camisa-barca-2012-img-4751",
  "camisa-madrid-2017-kiev-img-4298",
  "camisa-man-united-ronaldo-2008-img-6780",
]);

export const nombreManga = { corta: "Manga corta", larga: "Manga larga" };

export function admiteMangaLarga(id) {
  return modelosMangaLarga.has(id);
}

export function precioCamiseta(medio, manga) {
  return precios[medio].unitario + (manga === "larga" ? 500 : 0);
}

export function subtotalCarrito(medio, carrito) {
  return carrito.reduce((suma, item) => suma + precioCamiseta(medio, item.manga) * item.cantidad, 0);
}

export function inicialMinima(medio, unidades) {
  return precios[medio].inicial * unidades;
}

export const promocionNavidad = {
  codigo: "NAVIDAD10",
  descuento: 1000,
  vence: Date.parse("2026-12-07T00:00:00-04:00"),
};

export function descuentoNavidad(codigo, ahora = Date.now()) {
  return codigo === promocionNavidad.codigo && ahora < promocionNavidad.vence
    ? promocionNavidad.descuento
    : 0;
}
