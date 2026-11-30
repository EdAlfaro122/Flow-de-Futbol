import { precios } from "../../functions/precios";
import { usd } from "../firebase/tienda";

export default function PreciosEncargo({ className, resumido }) {
  if (resumido) {
    return (
      <div className={className}>
        <div><strong>USD:</strong> ${precios.USDT.unitario / 100} · Inicial desde ${precios.USDT.inicial / 100}.</div>
        <div><strong>Bolívares:</strong> ${precios.VES.unitario / 100} Bs BCV · Inicial desde ${precios.VES.inicial / 100} Bs BCV.</div>
      </div>
    );
  }
  return (
    <div className={className}>
      <div><strong>USD / USDT:</strong> {usd(precios.USDT.unitario)} por camisa · Inicial de {precios.USDT.inicial / 100} USDT por encargo</div>
      <div><strong>Bolívares:</strong> Equivalente a {usd(precios.VES.unitario)} por camisa · Inicial equivalente a {usd(precios.VES.inicial)} en Bs por camiseta</div>
    </div>
  );
}
