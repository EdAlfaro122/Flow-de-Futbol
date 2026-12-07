import { getAuth } from "firebase/auth";
import { getFunctions, httpsCallable } from "firebase/functions";
import app from "./config";

export const auth = app ? getAuth(app) : null;
const funciones = app ? getFunctions(app) : null;
const fechaCaracas = new Intl.DateTimeFormat("es-VE", {
  dateStyle: "long", timeZone: "America/Caracas",
});

export const fechaEntrega = (entrega) => fechaCaracas.format(entrega);

export async function llamar(nombre, datos) {
  if (!funciones) throw new Error("La tienda aún debe configurar Firebase.");
  return (await httpsCallable(funciones, nombre)(datos)).data;
}

export const usd = (centavos) => `$${(centavos / 100).toFixed(2)} USD`;
export const nombreMedio = { VES: "Bolívares (Bs)", USDT: "USDT por Binance" };
export const metodosEntrega = {
  mrw: "Envío por MRW (gratis)",
  retiro: "Retiro en Caracas",
};

export const nombreEntrega = { ...metodosEntrega, otraAgencia: "Otra agencia (envío por pagar)" };

export function centavos(valor) {
  return /^\d+(\.\d{1,2})?$/.test(valor) ? Math.round(Number(valor) * 100) : NaN;
}
