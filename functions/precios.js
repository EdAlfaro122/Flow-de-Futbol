export const precios = {
  USDT: { unitario: 4500, inicial: 1000 },
  VES: { unitario: 5500, inicial: 1500 },
};

export function inicialMinima(medio, unidades) {
  return precios[medio].inicial * (medio === "VES" ? unidades : 1);
}
