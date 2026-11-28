import { fechaCierre, fechaEntrega } from "../firebase/tanda";

export default function AvisoTanda({ tanda }) {
  if (!tanda) return null;
  if (tanda.cerrada) {
    return <aside className="aviso-tanda">La tanda de encargos cerró. La próxima fecha se anunciará aquí.</aside>;
  }

  const dias = Math.floor(tanda.restantes / 86_400_000);
  const restantes = dias > 1 ? `Quedan ${dias} días completos` :
    dias === 1 ? "Queda 1 día completo" : "Quedan menos de 24 horas";

  return (
    <aside className="aviso-tanda">
      <strong>{restantes} para encargar.</strong>{" "}
      Cierre el {fechaCierre(tanda.cierra)}. Entrega estimada el {fechaEntrega(tanda.entrega)}, sujeta a la confirmación de la inicial.
    </aside>
  );
}
