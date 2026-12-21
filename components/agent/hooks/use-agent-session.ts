"use client";

import type { Chat } from "@ai-sdk/react";
import { useQueryClient } from "@tanstack/react-query";
import { generateId } from "ai";
import { useEffect, useRef, useState } from "react";

import { savePreferredMode, usePreferredMode } from "@/components/agent/agent-mode-preference";
import { createAgentChat } from "@/components/agent/agent-transport";
import { useAgentConversationMutations } from "@/components/agent/hooks/use-agent-conversation-mutations";
import { useAgentConversations, useAgentSettings } from "@/components/agent/hooks/use-agent-queries";
import { conversationListQuery, conversationQuery, refreshAfterTurn } from "@/components/agent/queries";
import type { AgentConversationDetail, AgentUIMessage } from "@/components/agent/types";
import { latestConversationId } from "@/lib/agent/conversation-groups";
import type { AgentConversationScope } from "@/lib/agent/conversation-scope";
import { isSelectableMode } from "@/lib/ai/model-choices";
import { DEFAULT_AGENT_MODE, type AgentMode } from "@/lib/ai/modes";

export type TurnNotice = "stopped" | "interrupted";

// saved: la conversación como estaba en la base al abrirla; null si es nueva.
type SessionState =
  | { status: "idle" }
  | { status: "loading"; id: string | null }
  | { status: "error"; id: string; message: string }
  | { status: "ready"; id: string; chat: Chat<AgentUIMessage>; saved: AgentConversationDetail | null };

// La sesión del agente: qué conversación está abierta, su instancia Chat y el
// modo. Vive en el host (el Sheet o la página), así cerrar el Sheet no la
// pierde. El scope dice qué historial acompaña a la sesión. resumeLatest
// false arranca siempre una nueva (Nueva factura: cada factura es un pedido).
export const useAgentSession = ({ scope, resumeLatest = true }: { scope: AgentConversationScope; resumeLatest?: boolean }) => {
  const queryClient = useQueryClient();
  const [state, setState] = useState<SessionState>({ status: "idle" });
  const [modeOverride, setModeOverride] = useState<AgentMode | null>(null);
  const [notices, setNotices] = useState<Record<string, TurnNotice>>({});
  // Cada cambio de conversación invalida las lecturas que seguían en curso.
  const requestRef = useRef(0);
  const started = state.status !== "idle";
  const settings = useAgentSettings(started);
  const conversations = useAgentConversations(scope, started);
  const { setMode } = useAgentConversationMutations();

  const chat = state.status === "ready" ? state.chat : null;
  // Cambiar de conversación o salir de la página corta el stream anterior.
  useEffect(() => () => void chat?.stop(), [chat]);

  const createChat = (id: string, messages: AgentUIMessage[]) =>
    createAgentChat({
      id,
      messages,
      onFinish: ({ message, isAbort, isError }) => {
        // Sin línea de uso, sin error y sin Stop: el stream se cortó antes del
        // final (por ejemplo, el tope de duración de la función).
        const notice: TurnNotice | null = isAbort
          ? "stopped"
          : !isError && message.role === "assistant" && !message.metadata?.usage
            ? "interrupted"
            : null;
        if (notice) setNotices((current) => ({ ...current, [message.id]: notice }));
        refreshAfterTurn(queryClient, id);
      },
    });

  const begin = (next: SessionState) => {
    requestRef.current += 1;
    setModeOverride(null);
    setNotices({});
    setState(next);
    return requestRef.current;
  };

  const startNew = () => {
    const id = generateId();
    begin({ status: "ready", id, chat: createChat(id, []), saved: null });
  };

  const openConversation = async (id: string) => {
    const request = begin({ status: "loading", id });
    try {
      const data = await queryClient.fetchQuery(conversationQuery(id));
      if (request !== requestRef.current) return;
      setState({ status: "ready", id, chat: createChat(id, data.messages), saved: data.conversation });
    } catch (error) {
      if (request !== requestRef.current) return;
      const message = error instanceof Error ? error.message : "No se pudo abrir la conversación.";
      setState({ status: "error", id, message });
    }
  };

  // La primera vez que se abre el Sheet: en un presupuesto guardado (y en
  // Facturación) se retoma su última conversación; en crear (sin presupuesto)
  // se arranca una nueva.
  const ensureStarted = async () => {
    if (started) return;
    if (!resumeLatest || (scope.kind !== "budget" && scope.kind !== "billing")) return startNew();
    const request = begin({ status: "loading", id: null });
    const latest = await queryClient
      .fetchQuery(conversationListQuery(scope))
      .then(latestConversationId, () => null);
    if (request !== requestRef.current) return;
    if (latest) await openConversation(latest);
    else startNew();
  };

  const id = state.status === "idle" ? null : state.id;
  const saved = state.status === "ready" ? state.saved : null;
  // La fila del historial está al día (título del modelo, renombres); la leída
  // al abrir cubre una conversación que no entra en la lista.
  const conversation: AgentConversationDetail | null =
    (id ? conversations.data?.find((item) => item.id === id) : undefined) ?? saved;
  const persisted = conversation !== null;
  // Una conversación nueva arranca con el último modo elegido en este
  // navegador, si sigue disponible (con su clave configurada).
  const preferred = usePreferredMode();
  const usablePreferred =
    preferred && isSelectableMode(preferred) && (!settings.data || settings.data.modes.some((option) => option.id === preferred && !option.missingKey))
      ? preferred
      : null;
  // Una conversación guardada con un modo de OpenAI sigue como una nueva: lo que
  // muestra el selector es lo que se manda.
  const savedMode = saved && isSelectableMode(saved.mode) ? saved.mode : null;
  const mode = modeOverride ?? savedMode ?? usablePreferred ?? settings.data?.defaultMode ?? DEFAULT_AGENT_MODE;

  // El modo aplica a los turnos siguientes. Si la conversación ya existe en
  // la base se guarda ya; si no, viaja con el primer mensaje.
  const changeMode = (next: AgentMode) => {
    setModeOverride(next);
    savePreferredMode(next);
    if (id && persisted) setMode.mutate({ id, mode: next });
  };

  const onConversationDeleted = (deletedId: string) => {
    if (deletedId === id) startNew();
  };

  return {
    state,
    chat,
    conversationId: id,
    conversation,
    persisted,
    title: conversation?.title ?? null,
    mode,
    modes: settings.data?.modes ?? null,
    notices,
    changeMode,
    startNew,
    openConversation,
    ensureStarted,
    onConversationDeleted,
  };
};

export type AgentSession = ReturnType<typeof useAgentSession>;
