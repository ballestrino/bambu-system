import { AGENT_ATTACHMENT_ID_PATTERN } from "@/lib/agent/attachment-rules";
import { getOwnedAttachment } from "@/lib/agent/attachment-store";
import { isAgentSpreadsheetMediaType } from "@/lib/agent/spreadsheet-rules";
import { requireAdminSession } from "@/lib/require-admin-session";

// Sirve una imagen o una planilla (79) adjunta solo a quien la subió. No
// cambia nunca (un id por archivo): el navegador la guarda en su caché
// privado. Una planilla se descarga con su nombre.
export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireAdminSession();
  } catch {
    return new Response(null, { status: 403 });
  }

  const { id } = await params;
  if (!AGENT_ATTACHMENT_ID_PATTERN.test(id)) return new Response(null, { status: 404 });
  const attachment = await getOwnedAttachment(id, session.user.id);
  if (!attachment) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(attachment.data), {
    headers: {
      "Content-Type": attachment.mediaType,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      ...(isAgentSpreadsheetMediaType(attachment.mediaType)
        ? { "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(attachment.filename || "planilla.xlsx")}` }
        : {}),
    },
  });
}
