"use client";

import { Download, Loader2, Share } from "lucide-react";
import { useRouter } from "next/navigation";
import { type MouseEvent, useRef, useState } from "react";
import { toast } from "sonner";

import { getPdfHref } from "@/components/billing/billing-format";
import { fetchPdfFile, isIosStandalone, sharePdfFile } from "@/components/billing/pdf/billing-pdf-share";
import { cn } from "@/lib/utils";

// Descargar el PDF con un clic, sin abrirlo (feature 53). En la app
// instalada del iPhone, que no descarga, abre la hoja de compartir (Guardar
// en Archivos); si no la hay, lleva al visor, que tiene "Compartir".
export const BillingPdfDownload = ({ className, id, name }: { className?: string; id: string; name: string }) => {
  const router = useRouter();
  const href = getPdfHref(id, { download: true });
  const ready = useRef<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [waiting, setWaiting] = useState(false);

  const share = async (file: File) => {
    const result = await sharePdfFile(file);
    setWaiting(result === "retry");
    if (result === "retry") toast("El PDF está listo: tocá de nuevo para guardarlo");
    if (result === "failed") router.push(`/dashboard/billing/${id}/pdf`);
  };

  const onClick = async (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isIosStandalone()) return;
    event.preventDefault();
    if (ready.current) return share(ready.current);
    if (loading) return;
    setLoading(true);
    try {
      ready.current = await fetchPdfFile(href);
      await share(ready.current);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo traer el PDF");
    } finally {
      setLoading(false);
    }
  };

  const Icon = loading ? Loader2 : waiting ? Share : Download;
  return (
    <a
      aria-busy={loading}
      aria-label={`Descargar el PDF de ${name}`}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-lg text-ops-bamboo-strong hover:bg-ops-surface-muted focus-visible:ring-2 focus-visible:ring-ops-bamboo/40 focus-visible:outline-none",
        waiting && "bg-ops-bamboo/10",
        className
      )}
      download
      href={href}
      onClick={onClick}
      title="Descargar PDF"
    >
      <Icon aria-hidden className={cn("size-4", loading && "animate-spin")} />
    </a>
  );
};
