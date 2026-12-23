import { useId, type ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const outlineButton =
  "inline-flex h-11 items-center justify-center gap-[7px] whitespace-nowrap rounded-[10px] border border-ops-border bg-ops-surface px-3.5 text-[13.5px] font-semibold text-ops-text hover:bg-ops-surface-muted disabled:opacity-50";

export const primaryButton =
  "inline-flex h-11 items-center justify-center gap-[7px] whitespace-nowrap rounded-[10px] bg-ops-bamboo-strong px-[18px] text-[13.5px] font-semibold text-white hover:bg-ops-bamboo-strong/90 disabled:opacity-60 dark:text-ops-canvas";

export const iconButton =
  "grid size-11 shrink-0 place-items-center rounded-[10px] text-ops-text-muted hover:bg-ops-surface-muted hover:text-ops-text disabled:opacity-50 @4xl/products:size-10";

// Un campo con su etiqueta enlazada: children recibe el id del control.
export const ProductField = ({
  children,
  className,
  hint,
  label,
}: {
  children: (props: { "aria-describedby": string | undefined; id: string }) => ReactNode;
  className?: string;
  hint?: string;
  label: string;
}) => {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label className="text-[13px] font-semibold text-ops-text" htmlFor={id}>
        {label}
      </Label>
      {children({ "aria-describedby": hint ? hintId : undefined, id })}
      {hint ? (
        <p className="text-xs leading-relaxed text-ops-text-muted" id={hintId}>
          {hint}
        </p>
      ) : null}
    </div>
  );
};

export const FormMessage = ({ children }: { children: ReactNode }) => (
  <p
    className="rounded-[var(--ops-radius-control)] border border-red-300 bg-red-50 px-3 py-2 text-[13px] text-red-800 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-200"
    role="alert"
  >
    {children}
  </p>
);

export const StateMessage = ({ action, description, title }: { action?: ReactNode; description: string; title: string }) => (
  <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
    <p className="text-[15px] font-semibold text-ops-text">{title}</p>
    <p className="max-w-md text-[13.5px] text-ops-text-muted">{description}</p>
    {action ? <div className="mt-2">{action}</div> : null}
  </div>
);
