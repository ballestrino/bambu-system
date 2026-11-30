"use client";

import { useEffect } from "react";

const PRESENCE_API = "/api/agent/presence";

// sendBeacon es lo que llega cuando la app pasa a segundo plano: un fetch
// común puede quedar congelado con la página.
const sendPresence = (conversationId: string, away: boolean) => {
  const body = new Blob([JSON.stringify({ conversationId, away })], { type: "application/json" });
  if (navigator.sendBeacon?.(PRESENCE_API, body)) return;
  void fetch(PRESENCE_API, { method: "POST", body, keepalive: true }).catch(() => undefined);
};

// Mientras responde, el servidor sabe si este navegador está mirando: al
// cambiar de app (o de pestaña) se marca afuera y al volver se desmarca. Si
// al terminar sigue afuera, el servidor manda el aviso push.
export const useTurnPresence = (conversationId: string, busy: boolean) => {
  useEffect(() => {
    if (!busy) return;
    const onVisibility = () => sendPresence(conversationId, document.visibilityState === "hidden");
    const onPageHide = () => sendPresence(conversationId, true);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [conversationId, busy]);
};
