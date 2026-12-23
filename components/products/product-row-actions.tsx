import { Archive, ArchiveRestore, ExternalLink, Pencil } from "lucide-react";

import { productTitle } from "@/components/products/product-format";
import { iconButton, outlineButton } from "@/components/products/product-ui";
import type { ProductDto } from "@/lib/products/types";
import { cn } from "@/lib/utils";

export type ProductRowHandlers = {
  onArchive: (product: ProductDto) => void;
  onEdit: (product: ProductDto) => void;
  onRestore: (product: ProductDto) => void;
  restoringId?: string;
};

export const ProductSupplier = ({ product }: { product: ProductDto }) => {
  const name = product.supplier ?? (product.supplierUrl ? "Ver producto" : null);
  if (!name) return <span className="text-ops-text-muted">Sin proveedor</span>;
  if (!product.supplierUrl) return <span className="text-ops-text">{name}</span>;

  return (
    <a
      aria-label={`${productTitle(product)} en ${name} (se abre en otra pestaña)`}
      className="inline-flex min-h-11 max-w-full items-center gap-1 font-medium text-ops-bamboo-strong hover:underline @4xl/products:min-h-0"
      href={product.supplierUrl}
      rel="noopener noreferrer"
      target="_blank"
    >
      <span className="truncate">{name}</span>
      <ExternalLink className="size-3.5 shrink-0" />
    </a>
  );
};

export const ProductRowActions = ({
  labeled = false,
  onArchive,
  onEdit,
  onRestore,
  product,
  restoringId,
}: ProductRowHandlers & { labeled?: boolean; product: ProductDto }) => {
  const title = productTitle(product);
  const buttonClass = labeled ? cn(outlineButton, "flex-1") : iconButton;

  return (
    <div className={cn("flex items-center", labeled ? "gap-2" : "justify-end gap-0.5")}>
      {product.archived ? (
        <button
          aria-label={`Restaurar ${title}`}
          className={cn(outlineButton, labeled ? "flex-1" : "h-10")}
          disabled={restoringId === product.id}
          onClick={() => onRestore(product)}
          type="button"
        >
          <ArchiveRestore className="size-4" />
          Restaurar
        </button>
      ) : (
        <>
          <button aria-label={`Editar ${title}`} className={buttonClass} onClick={() => onEdit(product)} title="Editar" type="button">
            <Pencil className="size-4" />
            {labeled ? "Editar" : null}
          </button>
          <button aria-label={`Archivar ${title}`} className={buttonClass} onClick={() => onArchive(product)} title="Archivar" type="button">
            <Archive className="size-4" />
            {labeled ? "Archivar" : null}
          </button>
        </>
      )}
    </div>
  );
};
