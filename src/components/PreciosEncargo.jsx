import { precios } from "../../functions/precios";

export default function PreciosEncargo({ className }) {
  return (
    <div className={className}>
      <div><strong>USD:</strong> ${precios.USDT.unitario / 100} · Inicial desde ${precios.USDT.inicial / 100}.</div>
      <div><strong>Bolívares:</strong> ${precios.VES.unitario / 100} Bs BCV · Inicial desde ${precios.VES.inicial / 100} Bs BCV.</div>
    </div>
  );
}
