import { Bytes, collection, doc, getDocFromServer, runTransaction, serverTimestamp, Timestamp } from "firebase/firestore";
import { db } from "./config";

export async function prepararComprobante(archivo) {
  if (!archivo || !["image/jpeg", "image/png", "image/webp"].includes(archivo.type) ||
      archivo.size > 12 * 1024 * 1024) {
    throw new Error("Elige una imagen JPG, PNG o WebP de hasta 12 MB.");
  }
  const imagen = await createImageBitmap(archivo);
  const canvas = document.createElement("canvas");
  try {
    const escala = Math.min(1, 1600 / Math.max(imagen.width, imagen.height));
    canvas.width = Math.max(1, Math.round(imagen.width * escala));
    canvas.height = Math.max(1, Math.round(imagen.height * escala));
    const contexto = canvas.getContext("2d", { alpha: false });
    contexto.fillStyle = "white";
    contexto.fillRect(0, 0, canvas.width, canvas.height);
    contexto.drawImage(imagen, 0, 0, canvas.width, canvas.height);
  } finally {
    imagen.close();
  }
  const jpeg = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.78));
  if (!jpeg || jpeg.size > 700000) {
    throw new Error("La captura es demasiado grande. Recorta los bordes y vuelve a cargarla.");
  }
  return Bytes.fromUint8Array(new Uint8Array(await jpeg.arrayBuffer()));
}

export function referenciaPedido() {
  return doc(collection(db, "pedidos"));
}

export async function guardarPedido(ref, pedido, captura) {
  await runTransaction(db, async (tx) => {
    if ((await tx.get(ref)).exists()) return;
    tx.set(ref, {
      ...pedido, fecha: serverTimestamp(), entregaEstimada: Timestamp.fromMillis(pedido.entregaEstimada),
    });
    tx.set(doc(ref, "comprobantes", "inicial"), { imagen: captura });
  });
}

export async function descargarComprobante(id) {
  const captura = await getDocFromServer(doc(db, "pedidos", id, "comprobantes", "inicial"));
  if (!captura.exists()) throw new Error("El comprobante no está disponible.");
  return new Blob([captura.data().imagen.toUint8Array()], { type: "image/jpeg" });
}
