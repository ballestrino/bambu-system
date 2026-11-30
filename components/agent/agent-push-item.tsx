"use client";

import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";

import { AgentMenuSwitch } from "@/components/agent/agent-menu-switch";
import { usePushNotifications, type PushState } from "@/components/push/hooks/use-push-notifications";

const HINTS: Record<PushState, string> = {
  checking: "Revisando este aparato…",
  unconfigured: "Falta configurarlos en el servidor",
  unsupported: "Este navegador no acepta avisos",
  install: "Agregá Bambú a la pantalla de inicio para activarlos",
  denied: "Bloqueados en los ajustes del navegador",
  off: "Si salís de la app mientras responde",
  on: "Activados en este aparato",
};

// "Avisarme cuando responda" en el "…" de la conversación: un aviso al
// teléfono cuando termina una respuesta y no estabas mirando. Es por aparato.
export function AgentPushItem() {
  const { state, busy, enable, disable } = usePushNotifications();
  const on = state === "on";
  const usable = state === "on" || state === "off";
  return (
    <DropdownMenuPrimitive.CheckboxItem
      checked={on}
      disabled={!usable || busy}
      onCheckedChange={(checked) => void (checked === true ? enable() : disable())}
      onSelect={(event) => event.preventDefault()}
      className="flex min-h-11 cursor-default items-center gap-3 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:opacity-60 sm:min-h-0"
    >
      <span className="min-w-0 flex-1">
        <span className="block">Avisarme cuando responda</span>
        <span className="block text-xs text-ops-text-muted">{busy ? "Un momento…" : HINTS[state]}</span>
      </span>
      <AgentMenuSwitch on={on} />
    </DropdownMenuPrimitive.CheckboxItem>
  );
}
