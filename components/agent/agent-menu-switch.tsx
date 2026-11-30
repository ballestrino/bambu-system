import { cn } from "@/lib/utils";

// El switch que dibujan los ítems con casilla del "…" de la conversación
// (Plegar las propuestas, Avisarme cuando responda).
export function AgentMenuSwitch({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex h-[18px] w-8 shrink-0 items-center rounded-full p-0.5 transition-colors",
        on ? "bg-ops-bamboo-strong" : "bg-ops-text-muted/60"
      )}
    >
      <span
        className={cn("size-3.5 rounded-full bg-white shadow-sm transition-transform", on ? "translate-x-3.5" : "translate-x-0")}
      />
    </span>
  );
}
