"use client";

import type { Chat } from "@ai-sdk/react";
import { useQueryClient } from "@tanstack/react-query";
import type { ChatStatus } from "ai";
import { useCallback, useEffect, useRef, useState } from "react";

import { conversationQuery, refreshAfterTurn } from "@/components/agent/queries";
import type { AgentUIMessage } from "@/components/agent/types";

const POLL_MS = 2500;

const isStreaming = (status: ChatStatus) => status === "submitted" || status === "streaming";

// Sin respuesta completa al final: el último es del usuario, o una respuesta
// que no llegó a su línea de uso ni quedó detenida (el stream se cortó).
const endsIncomplete = (messages: AgentUIMessage[]) => {
  const last = messages.at(-1);
  if (!last) return false;
  return last.role === "user" || (!last.metadata?.usage && !last.metadata?.stopped);
};

// El turno corre en el servidor aunque este navegador se desconecte (el
// teléfono cambió de app, se cerró la pestaña). Al volver, o al abrir una
// conversación que sigue respondiendo, se pregunta a la base: si sigue, se
// espera leyéndola cada unos segundos; si terminó, se toma lo guardado.
export const useBackgroundTurn = ({
  chat,
  status,
  setMessages,
  clearError,
}: {
  chat: Chat<AgentUIMessage>;
  status: ChatStatus;
  setMessages: (messages: AgentUIMessage[]) => void;
  clearError: () => void;
}) => {
  const queryClient = useQueryClient();
  const [waiting, setWaiting] = useState(false);
  const waitingRef = useRef(false);
  const checkingRef = useRef(false);
  const againRef = useRef(false);
  const checkRef = useRef<() => Promise<void>>(async () => undefined);
  // El último error que se miró contra la base: hasta entonces no se muestra
  // (al volver al teléfono, el stream cortado da error aunque el turno siga).
  const [checkedError, setCheckedError] = useState<Error | undefined>(undefined);

  const setWaitingBoth = (value: boolean) => {
    waitingRef.current = value;
    setWaiting(value);
  };

  const check = useCallback(async () => {
    // Si ya se está leyendo, se vuelve a leer al terminar: pudo cambiar algo.
    if (checkingRef.current) {
      againRef.current = true;
      return;
    }
    checkingRef.current = true;
    try {
      const data = await queryClient.fetchQuery(conversationQuery(chat.id));
      // Mientras se leía, el usuario pudo mandar otro mensaje.
      if (isStreaming(chat.status)) return;
      if (data.turnRunning) {
        if (chat.status === "error") clearError();
        setWaitingBoth(true);
        return;
      }
      const wasWaiting = waitingRef.current;
      setWaitingBoth(false);
      // La base tiene la respuesta completa (o la parte que alcanzó a guardar).
      if (wasWaiting || chat.status === "error" || endsIncomplete(chat.messages)) {
        if (data.messages.length >= chat.messages.length || wasWaiting) {
          setMessages(data.messages);
          if (chat.status === "error") clearError();
          refreshAfterTurn(queryClient, chat.id);
        }
      }
    } catch {
      // Sin conexión todavía: lo intenta el próximo ciclo o al volver.
    } finally {
      checkingRef.current = false;
      setCheckedError(chat.error);
      if (againRef.current) {
        againRef.current = false;
        void checkRef.current();
      }
    }
  }, [chat, queryClient, setMessages, clearError]);

  // Los efectos llaman a la última versión sin volver a correr por ella.
  useEffect(() => {
    checkRef.current = check;
  });
  // Fuera del cuerpo del efecto: la lectura es asíncrona igual.
  const checkSoon = () => window.setTimeout(() => void checkRef.current(), 0);

  // Al abrir: una conversación que termina en un pedido sin respuesta puede
  // estar respondiendo en el servidor.
  useEffect(() => {
    if (isStreaming(chat.status) || !endsIncomplete(chat.messages)) return;
    const timer = checkSoon();
    return () => window.clearTimeout(timer);
  }, [chat]);

  // El stream se cortó con error (en el teléfono, al cambiar de app): el turno
  // puede seguir en el servidor.
  useEffect(() => {
    if (status !== "error") return;
    const timer = checkSoon();
    return () => window.clearTimeout(timer);
  }, [status]);

  // Al volver a la pestaña o recuperar la conexión.
  useEffect(() => {
    const onReturn = () => {
      if (document.visibilityState !== "visible" || isStreaming(chat.status)) return;
      if (waitingRef.current || chat.status === "error" || endsIncomplete(chat.messages)) {
        void checkRef.current();
      }
    };
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("online", onReturn);
    window.addEventListener("pageshow", onReturn);
    return () => {
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("online", onReturn);
      window.removeEventListener("pageshow", onReturn);
    };
  }, [chat]);

  // Mientras espera, lee la base; con la pestaña oculta no hace falta.
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void checkRef.current();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [waiting]);

  return { waiting, checkedError };
};
