import { toast } from "sonner";

import { downloadBlob } from "@/components/ops/shared/ops-download";

// La app instalada en el iPhone (pantalla de inicio) abre los enlaces dentro
// de sí misma, sin barra: un PDF queda a pantalla completa sin compartir ni
// volver, y los enlaces de descarga no hacen nada. Ahí el PDF se trae con
// fetch y se entrega a la hoja de compartir (Guardar en Archivos, WhatsApp…).
export const isIosStandalone = () => {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return standalone && ios;
};

const getFileName = (response: Response) =>
  /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "")?.[1] ?? "factura.pdf";

export const fetchPdfFile = async (href: string) => {
  const response = await fetch(href, { cache: "no-store" });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "No se pudo traer el PDF");
  }
  return new File([await response.blob()], getFileName(response), { type: "application/pdf" });
};

// Comparte el archivo; sin hoja de compartir, lo descarga.
export const sharePdfFile = async (file: File) => {
  if (!navigator.canShare?.({ files: [file] })) return downloadBlob(file.name, file);
  try {
    await navigator.share({ files: [file] });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    // Si la espera del PDF agotó el gesto, el archivo queda listo para el
    // próximo toque, que comparte al instante.
    if (error instanceof DOMException && error.name === "NotAllowedError") {
      toast("El PDF está listo: tocá de nuevo para compartirlo");
      return;
    }
    downloadBlob(file.name, file);
  }
};
