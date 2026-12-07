"use client";

import { FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

import { getPdfHref } from "@/components/billing/billing-format";
import { isIosStandalone } from "@/components/billing/pdf/billing-pdf-share";
import { cn } from "@/lib/utils";

// El PDF lo pide la ruta de admin a Biller en el momento. En la app
// instalada del iPhone abre el visor con "Volver" y "Compartir".
export const BillingPdfLink = ({ className, id, label = "PDF" }: { className?: string; id: string; label?: string }) => {
  const router = useRouter();

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isIosStandalone()) return;
    event.preventDefault();
    router.push(`/dashboard/billing/${id}/pdf`);
  };

  return (
    <a
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-ops-bamboo-strong hover:bg-ops-surface-muted focus-visible:ring-2 focus-visible:ring-ops-bamboo/40 focus-visible:outline-none",
        className
      )}
      href={getPdfHref(id)}
      onClick={onClick}
      rel="noopener"
      target="_blank"
    >
      <FileText aria-hidden className="size-3.5" />
      {label}
    </a>
  );
};
