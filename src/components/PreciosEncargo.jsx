import { precios } from "../../functions/precios";
import { usd } from "../firebase/tienda";

export default function PreciosEncargo({ className }) {
  return (
    <div className={className}>
      <div><strong>USD / USDT:</strong> {usd(precios.USDT.unitario)} por camisa · Inicial de {precios.USDT.inicial / 100} USDT</div>
      <div><strong>Bolívares:</strong> Equivalente a {usd(precios.VES.unitario)} por camisa · Inicial equivalente a {usd(precios.VES.inicial)} en Bs</div>
    </div>
  );
}
