"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import {
  OpsFormBody,
  opsFormControlClass,
  OpsFormDialogContent,
  OpsFormFooter,
  OpsFormHeader,
} from "@/components/ops/shared/ops-form-dialog";
import { mutationMessage, useProductMutations } from "@/components/products/hooks/use-product-mutations";
import { PackageLinesEditor, type PackageLineDraft } from "@/components/products/package-lines-editor";
import { productTitle, toInputText } from "@/components/products/product-format";
import { FormMessage, ProductField } from "@/components/products/product-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { parseQuantity } from "@/lib/products/product-price";
import type { ProductDto, ProductPackageDto } from "@/lib/products/types";
import { PackageFieldsSchema } from "@/schemas/products";

type PackageFormProps = { onClose: () => void; productPackage?: ProductPackageDto; products: ProductDto[] };

const PackageForm = ({ onClose, productPackage, products }: PackageFormProps) => {
  const { savePackage } = useProductMutations();
  const [error, setError] = useState("");
  const [name, setName] = useState(productPackage?.name ?? "");
  const [description, setDescription] = useState(productPackage?.description ?? "");
  const [lines, setLines] = useState<PackageLineDraft[]>(
    () => productPackage?.items.map(({ product, quantity }) => ({ product, quantity: toInputText(quantity) })) ?? []
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const unreadable = lines.find((line) => !parseQuantity(line.quantity));
    if (unreadable) return setError(`Revisá la cantidad de ${productTitle(unreadable.product)}: por ejemplo 2 o 0,5.`);

    const parsed = PackageFieldsSchema.safeParse({
      description,
      items: lines.map((line) => ({ productId: line.product.id, quantity: parseQuantity(line.quantity) ?? 0 })),
      name,
    });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Revisá los datos");

    setError("");
    savePackage.mutate(
      { ...parsed.data, id: productPackage?.id },
      {
        onError: (cause) => setError(mutationMessage(cause)),
        onSuccess: () => {
          toast.success(productPackage ? "Paquete guardado" : "Paquete creado");
          onClose();
        },
      }
    );
  };

  return (
    <form className="contents" noValidate onSubmit={submit}>
      <OpsFormHeader>
        <DialogTitle>{productPackage ? "Editar paquete" : "Nuevo paquete"}</DialogTitle>
        <DialogDescription>
          {productPackage
            ? "Los presupuestos que ya lo usaron no cambian."
            : "Un grupo de productos con nombre, para sumarlos juntos a un presupuesto."}
        </DialogDescription>
      </OpsFormHeader>
      <OpsFormBody className="grid content-start gap-4">
        <ProductField label="Nombre">
          {(props) => (
            <Input
              {...props}
              autoComplete="off"
              className={opsFormControlClass}
              maxLength={80}
              onChange={(event) => setName(event.target.value)}
              placeholder="Oficina chica"
              value={name}
            />
          )}
        </ProductField>
        <ProductField label="Descripción (opcional)">
          {(props) => (
            <Input
              {...props}
              autoComplete="off"
              className={opsFormControlClass}
              maxLength={300}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Para 2 visitas por semana"
              value={description}
            />
          )}
        </ProductField>
        <PackageLinesEditor lines={lines} onChange={setLines} products={products} />
        {error ? <FormMessage>{error}</FormMessage> : null}
      </OpsFormBody>
      <OpsFormFooter>
        <Button className="h-11" onClick={onClose} type="button" variant="outline">Cancelar</Button>
        <Button className="h-11" disabled={savePackage.isPending} type="submit">
          {savePackage.isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {productPackage ? "Guardar cambios" : "Crear paquete"}
        </Button>
      </OpsFormFooter>
    </form>
  );
};

export const PackageFormDialog = ({ open, ...props }: PackageFormProps & { open: boolean }) => (
  <Dialog onOpenChange={(next) => (next ? undefined : props.onClose())} open={open}>
    <OpsFormDialogContent size="lg">
      <PackageForm {...props} />
    </OpsFormDialogContent>
  </Dialog>
);
