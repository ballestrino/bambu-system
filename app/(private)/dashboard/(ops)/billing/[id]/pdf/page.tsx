import { notFound } from "next/navigation";

import { BillingPdfViewer } from "@/components/billing/pdf/billing-pdf-viewer";
import { getInvoicePdfTitle } from "@/data/billing/invoice-pdf";

// Visor del PDF de un comprobante emitido, para la app instalada en el
// iPhone, que abre los PDF sin barra para compartir ni volver. Solo admin.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const title = await getInvoicePdfTitle(id);
  if (!title) notFound();
  return <BillingPdfViewer id={id} title={title} />;
}
