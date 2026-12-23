"use client";

import { useId, useState, type FormEvent } from "react";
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
import { formatPriceDate, toPriceInputText } from "@/components/products/product-format";
import { draftNetPrice, ProductPriceFields, type PriceDraft } from "@/components/products/product-price-fields";
import { FormMessage, ProductField } from "@/components/products/product-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { ProductDto } from "@/lib/products/types";
import { ProductFieldsSchema } from "@/schemas/products";

type ProductFormProps = { categories: string[]; onClose: () => void; product?: ProductDto };

const ProductForm = ({ categories, onClose, product }: ProductFormProps) => {
  const categoriesId = useId();
  const { saveProduct } = useProductMutations();
  const [error, setError] = useState("");
  const [fields, setFields] = useState({
    name: product?.name ?? "",
    presentation: product?.presentation ?? "",
    category: product?.category ?? "",
    supplier: product?.supplier ?? "",
    supplierUrl: product?.supplierUrl ?? "",
  });
  const [price, setPrice] = useState<PriceDraft>({
    ivaPercent: product?.ivaPercent ?? 22,
    side: "net",
    text: product ? toPriceInputText(product.netPrice) : "",
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const values = { ...fields, ivaPercent: price.ivaPercent, netPrice: draftNetPrice(price) ?? Number.NaN };
    const parsed = ProductFieldsSchema.safeParse(values);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Revisá los datos");

    setError("");
    saveProduct.mutate(
      { ...parsed.data, id: product?.id },
      {
        onError: (cause) => setError(mutationMessage(cause)),
        onSuccess: () => {
          toast.success(product ? "Producto guardado" : "Producto agregado");
          onClose();
        },
      }
    );
  };

  const textField = (key: keyof typeof fields, label: string, extra: React.ComponentProps<typeof Input> = {}) => (
    <ProductField label={label}>
      {(props) => (
        <Input
          {...props}
          autoComplete="off"
          className={opsFormControlClass}
          onChange={(event) => setFields((current) => ({ ...current, [key]: event.target.value }))}
          value={fields[key]}
          {...extra}
        />
      )}
    </ProductField>
  );

  return (
    <form className="contents" noValidate onSubmit={submit}>
      <OpsFormHeader>
        <DialogTitle>{product ? "Editar producto" : "Nuevo producto"}</DialogTitle>
        <DialogDescription>
          {product
            ? `Precio del ${formatPriceDate(product.priceCheckedAt)}. Si lo cambiás, queda con la fecha de hoy.`
            : "Queda en el catálogo para usarlo en paquetes y presupuestos."}
        </DialogDescription>
      </OpsFormHeader>
      <OpsFormBody className="grid gap-4">
        {textField("name", "Nombre", { maxLength: 120, placeholder: "Agua lavandina" })}
        <div className="grid gap-4 sm:grid-cols-2">
          {textField("presentation", "Presentación (opcional)", { maxLength: 80, placeholder: "5 L" })}
          {textField("category", "Categoría (opcional)", { list: categoriesId, maxLength: 60, placeholder: "Químicos" })}
          <datalist id={categoriesId}>
            {categories.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </div>
        <ProductPriceFields draft={price} onChange={setPrice} />
        <div className="grid gap-4 sm:grid-cols-2">
          {textField("supplier", "Proveedor (opcional)", { maxLength: 80, placeholder: "Prolimpio" })}
          {textField("supplierUrl", "Link del producto (opcional)", { inputMode: "url", placeholder: "https://", type: "url" })}
        </div>
        {error ? <FormMessage>{error}</FormMessage> : null}
      </OpsFormBody>
      <OpsFormFooter>
        <Button className="h-11" onClick={onClose} type="button" variant="outline">Cancelar</Button>
        <Button className="h-11" disabled={saveProduct.isPending} type="submit">
          {saveProduct.isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {product ? "Guardar cambios" : "Agregar producto"}
        </Button>
      </OpsFormFooter>
    </form>
  );
};

// El formulario se monta al abrir: cada vez arranca con los datos guardados.
export const ProductFormDialog = ({ open, ...props }: ProductFormProps & { open: boolean }) => (
  <Dialog onOpenChange={(next) => (next ? undefined : props.onClose())} open={open}>
    <OpsFormDialogContent size="md">
      <ProductForm {...props} />
    </OpsFormDialogContent>
  </Dialog>
);
