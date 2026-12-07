export function admiteDorsal(producto, dorsal) {
  const opciones = producto.dorsales ?? [];
  if (producto.dorsalFijo === true) {
    return opciones.length === 1 && opciones[0] === dorsal;
  }
  return dorsal === "Sin dorsal" || dorsal === "personalizado" || opciones.includes(dorsal);
}
