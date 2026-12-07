import { precioCamiseta, precios } from "../../functions/precios";

export default function PreciosEncargo({ className, manga }) {
  return (
    <div className={className} aria-live={manga ? "polite" : undefined}>
      <div><strong>USDT:</strong> {precioCamiseta("USDT", manga) / 100} USDT · Inicial desde {precios.USDT.inicial / 100} USDT.</div>
      <div><strong>Bolívares:</strong> Equivalente a ${precioCamiseta("VES", manga) / 100} USD a tasa BCV · Inicial desde el equivalente a ${precios.VES.inicial / 100} USD.</div>
    </div>
  );
}
