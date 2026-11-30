"use client";

import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";

import { saveAgentFlag, useAgentFlag } from "@/components/agent/agent-browser-flags";
import { AgentMenuSwitch } from "@/components/agent/agent-menu-switch";

// "Plegar las propuestas" en el "…" de la conversación: un ítem con casilla
// (menuitemcheckbox) que se dibuja como un switch. El menú queda abierto al
// tocarlo: se ve el cambio en las tarjetas de atrás.
export function AgentFoldProposalsItem() {
  const folded = useAgentFlag("foldProposals");
  return (
    <DropdownMenuPrimitive.CheckboxItem
      checked={folded}
      onCheckedChange={(checked) => saveAgentFlag("foldProposals", checked === true)}
      onSelect={(event) => event.preventDefault()}
      className="flex min-h-11 cursor-default items-center gap-3 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground sm:min-h-0"
    >
      <span className="min-w-0 flex-1">
        <span className="block">Plegar las propuestas</span>
        <span className="block text-xs text-ops-text-muted">Una línea, con sus acciones</span>
      </span>
      <AgentMenuSwitch on={folded} />
    </DropdownMenuPrimitive.CheckboxItem>
  );
}
