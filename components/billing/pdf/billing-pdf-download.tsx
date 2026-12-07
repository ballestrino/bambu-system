"use client";

import { Download, Loader2 } from "lucide-react";
import { type MouseEvent, useRef, useState } from "react";
import { toast } from "sonner";

import { getPdfHref } from "@/components/billing/billing-format";
import { fetchPdfFile, isIosStandalone, sharePdfFile } from "@/components/billing/pdf/billing-pdf-share";
import { cn } from "@/lib/utils";

// Descargar el PDF con un clic, sin abrirlo (feature 53). En la app
// instalada del iPhone va por la hoja de compartir.
export const BillingPdfDownload = ({ className, id, name }: { className?: string; id: string; name: string }) => {
  const href = getPdfHref(id, { download: true });
  const ready = useRef<File | null>(null);
  const [loading, setLoading] = useState(false);

  const onClick = async (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isIosStandalone()) return;
    event.preventDefault();
    if (ready.current) return sharePdfFile(ready.current);
    if (loading) return;
    setLoading(true);
    try {
      ready.current = await fetchPdfFile(href);
      await sharePdfFile(ready.current);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo traer el PDF");
    } finally {
      setLoading(false);
    }
  };

  return (
    <a
      aria-busy={loading}
      aria-label={`Descargar el PDF de ${name}`}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-lg text-ops-bamboo-strong hover:bg-ops-surface-muted focus-visible:ring-2 focus-visible:ring-ops-bamboo/40 focus-visible:outline-none",
        className
      )}
      download
      href={href}
      onClick={onClick}
      title="Descargar PDF"
    >
      {loading ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Download aria-hidden className="size-4" />}
    </a>
  );
};
