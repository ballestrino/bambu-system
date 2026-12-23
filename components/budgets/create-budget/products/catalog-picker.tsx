"use client";

import { useState, type ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";

import { CatalogPickerState } from "@/components/budgets/create-budget/products/catalog-picker-state";
import { creatorOutlineButtonClass, creatorPrimaryButtonClass } from "@/components/budgets/create-budget/creator-ui";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ProductCatalog } from "@/lib/products/types";
import { normalizeSearchText } from "@/lib/search-text";
import { cn } from "@/lib/utils";

export type CatalogPickerOption = {
  detail: string;
  // Cuánto hay ya en el presupuesto.
  inBudget?: string;
  id: string;
  price: string;
  title: string;
};

type CatalogPickerProps = {
  catalog: UseQueryResult<ProductCatalog>;
  // Los productos se eligen de a varios; un paquete, de a uno.
  closeOnPick?: boolean;
  description: string;
  emptyMessage: string;
  groups: { heading?: string; options: CatalogPickerOption[] }[];
  icon: ReactNode;
  label: string;
  onPick: (id: string) => void;
  searchLabel: string;
};

const matchesEveryWord = (_value: string, query: string, keywords?: string[]) => {
  const text = normalizeSearchText(keywords?.join(" ") ?? "");
  return normalizeSearchText(query).split(/\s+/).every((word) => text.includes(word)) ? 1 : 0;
};

// Elegir del catálogo: una ventana chica en escritorio y una hoja en el celular.
export const CatalogPicker = ({
  catalog, closeOnPick = false, description, emptyMessage, groups, icon, label, onPick, searchLabel,
}: CatalogPickerProps) => {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next && catalog.isStale && !catalog.isFetching) void catalog.refetch();
  };

  const trigger = (
    <button className={cn(creatorOutlineButtonClass, "max-sm:flex-1")} type="button">
      {icon}
      {label}
    </button>
  );
  const ready = catalog.data && groups.some((group) => group.options.length);
  const content = ready ? (
    <Command className="min-h-0 rounded-none bg-transparent" filter={matchesEveryWord}>
      <CommandInput aria-label={searchLabel} autoFocus={!isMobile} placeholder={searchLabel} />
      <CommandList className={cn("overscroll-contain", isMobile && "min-h-0 max-h-none flex-1")}>
        <CommandEmpty>No hay nada con ese nombre.</CommandEmpty>
        {groups.map((group) => (
          <CommandGroup heading={group.heading} key={group.heading ?? ""}>
            {group.options.map((option) => (
              <CommandItem
                className="min-h-11 gap-3"
                key={option.id}
                keywords={[option.title, option.detail, group.heading ?? ""]}
                onSelect={() => {
                  onPick(option.id);
                  if (closeOnPick) setOpen(false);
                }}
                value={option.id}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-ops-text">{option.title}</span>
                  {option.detail ? <span className="block text-xs text-ops-text-muted">{option.detail}</span> : null}
                  {option.inBudget ? <span className="block text-xs font-semibold text-ops-bamboo-strong">{option.inBudget}</span> : null}
                </span>
                <span className="shrink-0 tabular-nums text-ops-text">{option.price}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      <div className="flex items-center justify-between gap-3 border-t border-ops-border px-3 py-2">
        <span className="text-xs text-ops-text-muted">Precios sin IVA</span>
        {closeOnPick ? null : (
          <button className={creatorPrimaryButtonClass} onClick={() => setOpen(false)} type="button">
            Listo
          </button>
        )}
      </div>
    </Command>
  ) : (
    <CatalogPickerState catalog={catalog} emptyMessage={emptyMessage} />
  );

  if (isMobile) {
    return (
      <Sheet onOpenChange={onOpenChange} open={open}>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
        <SheetContent
          className="h-[min(80dvh,36rem)]! max-h-[calc(100dvh-0.5rem)] gap-0 overflow-hidden rounded-t-[var(--ops-radius-dialog)] border-ops-border bg-ops-surface p-0"
          onOpenAutoFocus={(event) => event.preventDefault()}
          side="bottom"
        >
          <SheetHeader className="border-b border-ops-border bg-ops-surface-muted px-4 pb-3 pt-4 text-left">
            <SheetTitle>{label}</SheetTitle>
            <SheetDescription>{description}</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-hidden pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1">{content}</div>
        </SheetContent>
      </Sheet>
    );
  }

  // modal: dentro del panel del agente, sin esto la lista no se mueve con la rueda.
  return (
    <Popover modal onOpenChange={onOpenChange} open={open}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={label}
        className="flex max-h-(--radix-popover-content-available-height) w-[min(26rem,calc(100vw-1.5rem))] flex-col overflow-hidden border-ops-border bg-ops-surface p-0"
        collisionPadding={12}
      >
        {content}
      </PopoverContent>
    </Popover>
  );
};
