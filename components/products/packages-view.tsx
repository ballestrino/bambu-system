import { Pencil, Plus, Trash2 } from "lucide-react";

import { opsSurface } from "@/components/ops/shared/ops-theme";
import { formatPrice, formatQuantity, productTitle } from "@/components/products/product-format";
import { outlineButton, StateMessage } from "@/components/products/product-ui";
import { packageTotals } from "@/lib/products/product-price";
import type { ProductPackageDto } from "@/lib/products/types";
import { cn } from "@/lib/utils";

type PackageHandlers = {
  onDelete: (productPackage: ProductPackageDto) => void;
  onEdit: (productPackage: ProductPackageDto) => void;
};

const PackageCard = ({ onDelete, onEdit, productPackage }: PackageHandlers & { productPackage: ProductPackageDto }) => {
  const { description, items, name, netTotal } = productPackage;

  return (
    <li className={cn(opsSurface.panel, "flex min-w-0 flex-col gap-3 p-4")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold break-words text-ops-text">{name}</h3>
          {description ? <p className="text-[13px] break-words text-ops-text-muted">{description}</p> : null}
        </div>
        <div className="shrink-0 text-right tabular-nums">
          <p className="text-[15px] font-semibold text-ops-text">
            {formatPrice(netTotal)} <span className="text-xs font-normal text-ops-text-muted">sin IVA</span>
          </p>
          <p className="text-[13px] text-ops-text-muted">{formatPrice(packageTotals(items).gross)} con IVA</p>
        </div>
      </div>
      <ul className="flex flex-1 flex-col gap-1 border-t border-ops-border pt-3 text-[13.5px]">
        {items.map(({ product, quantity }) => (
          <li className="flex gap-2" key={product.id}>
            <span className="w-10 shrink-0 text-right font-semibold tabular-nums text-ops-text">{formatQuantity(quantity)}</span>
            <span className="min-w-0 break-words text-ops-text">
              {productTitle(product)}
              {product.archived ? <span className="text-ops-text-muted"> (archivado)</span> : null}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <button aria-label={`Editar ${name}`} className={cn(outlineButton, "flex-1")} onClick={() => onEdit(productPackage)} type="button">
          <Pencil className="size-4" />
          Editar
        </button>
        <button aria-label={`Borrar ${name}`} className={cn(outlineButton, "flex-1")} onClick={() => onDelete(productPackage)} type="button">
          <Trash2 className="size-4" />
          Borrar
        </button>
      </div>
    </li>
  );
};

export const PackagesView = ({
  onCreate,
  packages,
  ...handlers
}: PackageHandlers & { onCreate: () => void; packages: ProductPackageDto[] }) =>
  packages.length ? (
    <ul className="grid gap-3 @3xl/products:grid-cols-2 @6xl/products:grid-cols-3">
      {packages.map((productPackage) => (
        <PackageCard key={productPackage.id} productPackage={productPackage} {...handlers} />
      ))}
    </ul>
  ) : (
    <div className={opsSurface.panel}>
      <StateMessage
        action={
          <button className={outlineButton} onClick={onCreate} type="button">
            <Plus className="size-4" />
            Nuevo paquete
          </button>
        }
        description="Juntá los productos que llevás siempre a un tipo de servicio, con sus cantidades, y sumalos de una vez al presupuesto."
        title="Todavía no hay paquetes"
      />
    </div>
  );
