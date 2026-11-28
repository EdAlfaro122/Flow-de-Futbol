import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "./config";

const fechaCaracas = new Intl.DateTimeFormat("es-VE", {
  dateStyle: "long", timeZone: "America/Caracas",
});
const horaCaracas = new Intl.DateTimeFormat("es-VE", {
  timeStyle: "short", timeZone: "America/Caracas",
});

export function useTanda() {
  const [tanda, setTanda] = useState(undefined);
  const [ahora, setAhora] = useState(Date.now);
  useEffect(() => {
    if (!db) return;
    return onSnapshot(doc(db, "configuracionPublica", "tanda"), (snap) => {
      const datos = snap.data();
      const cierra = datos?.cierre?.toMillis?.();
      const entrega = datos?.entrega?.toMillis?.();
      setAhora(Date.now());
      setTanda(Number.isFinite(cierra) && entrega > cierra ? { cierra, entrega } : null);
    }, () => setTanda(null));
  }, []);
  useEffect(() => {
    if (!tanda) return;
    const timer = setInterval(() => setAhora(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, [tanda]);

  return tanda && { ...tanda, cerrada: ahora >= tanda.cierra, restantes: tanda.cierra - ahora };
}

export const fechaEntrega = (entrega) => fechaCaracas.format(entrega);

export function fechaCierre(cierre) {
  return `${fechaCaracas.format(cierre)} a las ${horaCaracas.format(cierre)} (hora de Venezuela)`;
}
