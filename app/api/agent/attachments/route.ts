import {
  AGENT_IMAGE_MAX_BYTES,
  agentAttachmentUrl,
  IMAGE_TOO_LARGE_MESSAGE,
} from "@/lib/agent/attachment-rules";
import { createAgentAttachment } from "@/lib/agent/attachment-store";
import { detectImageMediaType } from "@/lib/agent/image-signature";
import { parseSpreadsheet } from "@/lib/agent/spreadsheet-read";
import {
  AGENT_SPREADSHEET_MAX_BYTES,
  AGENT_SPREADSHEET_MEDIA_TYPE,
  hasZipSignature,
  SPREADSHEET_FORMAT_MESSAGE,
  SPREADSHEET_TOO_LARGE_MESSAGE,
  SPREADSHEET_UNREADABLE_MESSAGE,
} from "@/lib/agent/spreadsheet-rules";
import { requireAdminSession } from "@/lib/require-admin-session";
import { agentAttachmentFieldsSchema, agentSpreadsheetFieldsSchema } from "@/schemas/agent";

// Sube una imagen del composer, ya achicada por el navegador, o una planilla
// .xlsx (79). Una por pedido: así ninguno se acerca al corte de 4,5 MB de
// Vercel, aunque el mensaje lleve siete. Queda sin mensaje hasta que se envía.
export const runtime = "nodejs";

const jsonError = (error: string, status: number) => Response.json({ error }, { status });

type Saved = { userId: string; mediaType: string; filename: string | null; width: number; height: number; data: Uint8Array<ArrayBuffer> };

const save = async (input: Saved, failure: string) => {
  try {
    const attachment = await createAgentAttachment(input);
    return Response.json({ ...attachment, url: agentAttachmentUrl(attachment.id) }, { status: 201 });
  } catch (error) {
    console.error("Agent attachment upload failed:", error);
    return jsonError(failure, 500);
  }
};

// Una planilla: un ZIP que exceljs abre. Se lee entera acá, así una que no se
// puede leer no llega al mensaje.
const saveSpreadsheet = async (userId: string, file: Blob, form: FormData) => {
  if (file.size > AGENT_SPREADSHEET_MAX_BYTES) return jsonError(SPREADSHEET_TOO_LARGE_MESSAGE, 413);
  const fields = agentSpreadsheetFieldsSchema.safeParse({ filename: form.get("filename") ?? undefined });
  if (!fields.success) return jsonError(SPREADSHEET_FORMAT_MESSAGE, 415);
  const data = new Uint8Array(await file.arrayBuffer());
  if (!hasZipSignature(data)) return jsonError(SPREADSHEET_FORMAT_MESSAGE, 415);
  try {
    await parseSpreadsheet(data);
  } catch {
    return jsonError(SPREADSHEET_UNREADABLE_MESSAGE, 415);
  }
  const input = { userId, mediaType: AGENT_SPREADSHEET_MEDIA_TYPE, filename: fields.data.filename, width: 0, height: 0, data };
  return save(input, "No se pudo guardar la planilla. Probá de nuevo.");
};

export async function POST(request: Request) {
  let session;
  try {
    session = await requireAdminSession();
  } catch {
    return jsonError("Necesitás iniciar sesión como administrador", 403);
  }

  const form = await request.formData().catch(() => null);
  const spreadsheet = form?.get("spreadsheet");
  if (form && spreadsheet instanceof Blob && spreadsheet.size > 0) return saveSpreadsheet(session.user.id, spreadsheet, form);

  const image = form?.get("image");
  if (!form || !(image instanceof Blob) || image.size === 0) return jsonError("Falta la imagen", 400);
  if (image.size > AGENT_IMAGE_MAX_BYTES) return jsonError(IMAGE_TOO_LARGE_MESSAGE, 413);
  const fields = agentAttachmentFieldsSchema.safeParse({
    width: form.get("width"),
    height: form.get("height"),
    filename: form.get("filename") ?? undefined,
  });
  if (!fields.success) return jsonError("Pedido inválido", 400);

  const data = new Uint8Array(await image.arrayBuffer());
  const mediaType = detectImageMediaType(data);
  if (!mediaType) return jsonError("El archivo no es una imagen JPEG, PNG o WEBP.", 415);

  const input = { userId: session.user.id, mediaType, filename: fields.data.filename || null, width: fields.data.width, height: fields.data.height, data };
  return save(input, "No se pudo guardar la imagen. Probá de nuevo.");
}
