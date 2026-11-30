import { consumeStream, createIdGenerator, createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { after } from "next/server";

import { endActiveTurn, isViewerAway, watchTurnStop } from "@/lib/agent/active-turn";
import { generateConversationTitle } from "@/lib/agent/conversation-title";
import { toAgentErrorMessage } from "@/lib/agent/errors";
import type { AgentUIMessage } from "@/lib/agent/messages";
import { runAgentTurn } from "@/lib/agent/run";
import { prepareAgentTurn } from "@/lib/agent/turn";
import { finishAgentTurn } from "@/lib/agent/turn-finish";
import { notifyTurnFinished, watchClientDisconnect } from "@/lib/agent/turn-notify";
import { createUsageCollector, summarizeUsage } from "@/lib/agent/usage-collector";
import { requireAdminSession } from "@/lib/require-admin-session";
import { agentChatRequestSchema } from "@/schemas/agent";

// Ruta y no Server Action: una acción no puede devolver un stream de mensajes
// con partes de tools. Se mantiene fina: la lógica vive en lib/agent.
export const runtime = "nodejs";
// El máximo de Vercel Hobby con Fluid compute (activo en el proyecto). Con 60
// se cortaba un tercio de los turnos de Medio (xhigh); mientras espera a
// OpenAI la función no consume Active CPU, y Stop corta el turno. Si cambia,
// revisar ACTIVE_TURN_STALE_MS (lib/agent/active-turn.ts).
export const maxDuration = 300;

const generateMessageId = createIdGenerator({ prefix: "msg", size: 16 });

const jsonError = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  let session;
  try {
    session = await requireAdminSession();
  } catch {
    return jsonError("Necesitás iniciar sesión como administrador", 403);
  }

  const parsed = agentChatRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Pedido inválido", 400);
  const body = parsed.data;
  const actor = { id: session.user.id, name: session.user.name ?? null };

  let turnId: string | null = null;
  try {
    const turn = await prepareAgentTurn(actor, body);
    if (!turn.ok) return jsonError(turn.error, turn.status);
    turnId = turn.turnId;

    // El turno no depende de la conexión: si el navegador se va (el teléfono
    // cambia de app), sigue y se guarda. Lo corta el Stop, que llega por la
    // base (lib/agent/active-turn.ts).
    const controller = new AbortController();
    const stopWatch = watchTurnStop(body.id, turn.turnId, controller);
    const usage = createUsageCollector();
    const { execute } = await runAgentTurn({
      actorId: actor.id,
      conversationId: body.id,
      mode: body.mode,
      skill: body.skill,
      instructions: turn.instructions,
      messages: turn.messages,
      budgetContext: turn.budgetContext,
      grounding: turn.grounding,
      teamContext: turn.teamContext,
      usage,
      startMetadata: { mode: body.mode, skill: body.skill, createdAt: new Date().toISOString() },
      abortSignal: controller.signal,
    });

    if (turn.needsTitle) {
      after(() =>
        generateConversationTitle({
          conversationId: body.id,
          actorId: actor.id,
          mode: body.mode,
          text: turn.userText,
          replaceTitle: turn.conversationTitle,
        })
      );
    }

    // Un turno puede tener varios tramos si sigue solo (lib/agent/run.ts):
    // todos van en un mismo mensaje, y el finish con el consumo sale al final.
    let autoContinues = 0;
    let finalMessage: AgentUIMessage | null = null;
    const stream = createUIMessageStream<AgentUIMessage>({
      originalMessages: turn.messages,
      generateId: generateMessageId,
      execute: async ({ writer }) => {
        const outcome = await execute(writer);
        autoContinues = outcome.autoContinues;
        if (!outcome.completed) return;
        writer.write({
          type: "finish",
          messageMetadata: {
            usage: summarizeUsage(usage.entries()),
            ...(autoContinues ? { autoContinues } : {}),
          },
        });
      },
      onEnd: ({ responseMessage, isAborted }) => {
        finalMessage = responseMessage;
        return finishAgentTurn({
          conversationId: body.id,
          responseMessage,
          mode: body.mode,
          skill: body.skill,
          entries: usage.entries(),
          autoContinues,
          // El stream puede cerrarse antes de ver el abort.
          stopped: isAborted || controller.signal.aborted,
        });
      },
      onError: toAgentErrorMessage,
    });

    // Una copia del stream se lee acá hasta el final aunque el navegador
    // corte la suya: así llega onEnd y la respuesta se guarda. after() mantiene
    // viva la función hasta entonces y recién ahí libera la conversación.
    let drained: Promise<void> = Promise.resolve();
    const { response, clientLeft } = watchClientDisconnect(createUIMessageStreamResponse({
      stream,
      consumeSseStream: ({ stream: copy }) => {
        drained = consumeStream({ stream: copy, onError: (error) => console.error("Agent stream failed:", error) });
      },
    }));
    const finishedTurnId = turn.turnId;
    after(async () => {
      await drained;
      stopWatch.cancel();
      // El teléfono que cambia de app no siempre corta la conexión: lo avisa
      // el navegador al pasar a segundo plano (/api/agent/presence).
      const viewerAway = await isViewerAway(body.id, finishedTurnId).catch(() => false);
      await endActiveTurn(body.id, finishedTurnId);
      // Si no estaba mirando al terminar, un aviso al teléfono. Uno que se
      // detuvo con Stop no: lo cortó el usuario.
      if ((viewerAway || clientLeft() || request.signal.aborted) && !controller.signal.aborted) {
        await notifyTurnFinished({ userId: actor.id, conversationId: body.id, message: finalMessage });
      }
    });
    return response;
  } catch (error) {
    console.error("Agent chat failed:", error);
    if (turnId) await endActiveTurn(body.id, turnId).catch(() => undefined);
    return jsonError(toAgentErrorMessage(error), 500);
  }
}
