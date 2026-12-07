import "server-only";

import { formatCfeNumber, getShortCfeLabel } from "@/components/billing/billing-format";
import { db } from "@/lib/db";
import { requireAdminSession } from "@/lib/require-admin-session";

// Título del visor del PDF (app instalada en el iPhone): "e-Factura MF 672168".
// Null si el comprobante no existe o no está emitido.
export const getInvoicePdfTitle = async (invoiceId: string) => {
  await requireAdminSession();
  const invoice = await db.invoice.findUnique({
    where: { id: invoiceId },
    select: { billerId: true, cfeType: true, number: true, series: true },
  });
  if (!invoice?.billerId) return null;
  return `${getShortCfeLabel(invoice.cfeType)} ${formatCfeNumber(invoice.series, invoice.number ?? invoice.billerId)}`;
};
