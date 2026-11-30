import { fechaCierre, fechaEntrega } from "../firebase/tanda";

export default function AvisoTanda({ tanda }) {
  if (!tanda) return null;
  if (tanda.cerrada) {
    return <aside className="aviso-tanda">La tanda de encargos cerró. La próxima fecha se anunciará aquí.</aside>;
  }

  const dias = Math.floor(tanda.restantes / 86_400_000);
  const restantes = dias > 1 ? `Quedan ${dias} días` :
    dias === 1 ? "Queda 1 día" : "Quedan menos de 24 horas";

  return (
    <aside className="aviso-tanda">
      <strong>{restantes} para encargar.</strong>
      <span>Cierre de pedido: {fechaCierre(tanda.cierra)}.</span>
      <span>Entrega estimada: {fechaEntrega(tanda.entrega)}.</span>
    </aside>
  );
}
