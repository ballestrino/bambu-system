"use client";

import { ChevronLeft, Loader2, Share } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { getPdfHref } from "@/components/billing/billing-format";
import { fetchPdfFile, sharePdfFile } from "@/components/billing/pdf/billing-pdf-share";

const buttonClass =
  "inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-[15px] font-semibold text-ops-bamboo-strong hover:bg-ops-surface-muted focus-visible:ring-2 focus-visible:ring-ops-bamboo/40 focus-visible:outline-none disabled:opacity-60";

// Visor del PDF para la app instalada en el iPhone, que no tiene barra:
// "Volver" y "Compartir" arriba, el PDF abajo. El archivo se trae una vez al
// abrir: se muestra desde memoria y "Compartir" abre la hoja en el mismo toque.
export const BillingPdfViewer = ({ id, title }: { id: string; title: string }) => {
  const router = useRouter();
  const [pdf, setPdf] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let url: string | null = null;
    fetchPdfFile(getPdfHref(id, { download: true }))
      .then((file) => {
        if (!active) return;
        url = URL.createObjectURL(file);
        setPdf({ file, url });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setFailed(true);
        toast.error(error instanceof Error ? error.message : "No se pudo traer el PDF");
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  const share = async (file: File) => {
    const result = await sharePdfFile(file);
    if (result === "retry") toast("Tocá Compartir de nuevo");
    if (result === "failed") toast.error("Este teléfono no deja compartir el PDF desde la app");
  };

  const back = () => (window.history.length > 1 ? router.back() : router.push("/dashboard/billing"));

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-ops-canvas">
      <header className="flex flex-none items-center gap-2 border-b border-ops-border bg-ops-surface px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <button className={buttonClass} onClick={back} type="button">
          <ChevronLeft aria-hidden className="size-5" />
          Volver
        </button>
        <h1 className="min-w-0 flex-1 truncate text-center text-[15px] font-semibold text-ops-text">{title}</h1>
        <button
          className={buttonClass}
          disabled={!pdf}
          onClick={() => pdf && share(pdf.file)}
          title={failed ? "No se pudo traer el PDF" : undefined}
          type="button"
        >
          {pdf || failed ? <Share aria-hidden className="size-[18px]" /> : <Loader2 aria-hidden className="size-[18px] animate-spin" />}
          Compartir
        </button>
      </header>
      {pdf ? (
        // iOS agranda el iframe al tamaño del PDF: el contenedor hace el
        // scroll y el ancho queda fijo al de la pantalla (1px + min-width).
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-white">
          <iframe className="block h-full w-px min-w-full border-0" src={pdf.url} title={title} />
        </div>
      ) : (
        <p className="flex flex-1 items-center justify-center text-[15px] text-ops-text-muted">
          {failed ? "No se pudo traer el PDF." : "Trayendo el PDF…"}
        </p>
      )}
    </div>
  );
};
