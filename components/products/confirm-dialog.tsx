"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";

import { mutationMessage } from "@/components/products/hooks/use-product-mutations";
import { FormMessage } from "@/components/products/product-ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type Confirmation = {
  confirmLabel: string;
  description: string;
  onConfirm: () => Promise<unknown>;
  title: string;
};

const ConfirmBody = ({ confirmation, onClose }: { confirmation: Confirmation; onClose: () => void }) => {
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  const confirm = async () => {
    setError("");
    setIsPending(true);
    try {
      await confirmation.onConfirm();
      onClose();
    } catch (cause) {
      setError(mutationMessage(cause));
    } finally {
      setIsPending(false);
    }
  };

  return (
    <>
      <DialogHeader className="text-left">
        <DialogTitle className="pr-6 leading-snug">{confirmation.title}</DialogTitle>
        <DialogDescription>{confirmation.description}</DialogDescription>
      </DialogHeader>
      {error ? <FormMessage>{error}</FormMessage> : null}
      <DialogFooter>
        <Button className="h-11" disabled={isPending} onClick={onClose} type="button" variant="outline">
          Cancelar
        </Button>
        <Button className="h-11" disabled={isPending} onClick={() => void confirm()} type="button" variant="destructive">
          {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {confirmation.confirmLabel}
        </Button>
      </DialogFooter>
    </>
  );
};

// El último pedido queda puesto mientras el diálogo se cierra.
export const ConfirmDialog = ({
  confirmation,
  onClose,
  open,
}: {
  confirmation: Confirmation | null;
  onClose: () => void;
  open: boolean;
}) => (
  <Dialog onOpenChange={(next) => (next ? undefined : onClose())} open={open}>
    <DialogContent className="border-ops-border bg-ops-surface">
      {confirmation ? <ConfirmBody confirmation={confirmation} onClose={onClose} /> : null}
    </DialogContent>
  </Dialog>
);
