const imagenesDestacadas = [
  "images/argentina-local-messi.webp",
  "images/barcelona-local.webp",
  "images/realmadrid-local.webp",
];

export function ordenarCatalogo(productos) {
  const destacados = [];
  const restantes = [];

  for (const producto of productos) {
    const indice = imagenesDestacadas.indexOf(producto.imagen?.replace(/^\/+/, ""));
    if (indice === -1 || destacados[indice]) {
      restantes.push(producto);
    } else {
      destacados[indice] = { ...producto, esDestacado: true };
    }
  }

  return [...destacados.filter(Boolean), ...restantes];
}
