import { setViewerAway } from "@/lib/agent/active-turn";
import { requireAdminSession } from "@/lib/require-admin-session";
import { agentPresenceSchema } from "@/schemas/agent";

// Ruta y no Server Action: la llama navigator.sendBeacon al pasar la app a
// segundo plano, que es lo único que llega cuando el teléfono cambia de app.
export const runtime = "nodejs";

export async function POST(request: Request) {
  let session;
  try {
    session = await requireAdminSession();
  } catch {
    return new Response(null, { status: 403 });
  }
  const parsed = agentPresenceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  await setViewerAway(parsed.data.conversationId, session.user.id, parsed.data.away);
  return new Response(null, { status: 204 });
}
