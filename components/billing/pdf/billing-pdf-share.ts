import { downloadBlob } from "@/components/ops/shared/ops-download";

// La app instalada en el iPhone (pantalla de inicio) abre los enlaces dentro
// de sí misma, sin barra: un PDF queda a pantalla completa sin compartir ni
// volver, y no descarga nada (ni enlaces ni blobs). Ahí el PDF se trae con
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

// "shared": la hoja se abrió (o se descargó, fuera del iPhone); "cancelled":
// la persona la cerró; "retry": la espera del PDF agotó el toque y el
// próximo comparte al instante; "failed": no hay hoja de compartir.
export type ShareResult = "cancelled" | "failed" | "retry" | "shared";

export const sharePdfFile = async (file: File): Promise<ShareResult> => {
  const ios = isIosStandalone();
  if (!navigator.canShare?.({ files: [file] })) {
    if (ios) return "failed";
    downloadBlob(file.name, file);
    return "shared";
  }
  try {
    await navigator.share({ files: [file] });
    return "shared";
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    if (name === "AbortError") return "cancelled";
    if (name === "NotAllowedError") return "retry";
    if (ios) return "failed";
    downloadBlob(file.name, file);
    return "shared";
  }
};
