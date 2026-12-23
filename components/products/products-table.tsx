import { formatPrice, formatPriceDate } from "@/components/products/product-format";
import { ProductRowActions, ProductSupplier, type ProductRowHandlers } from "@/components/products/product-row-actions";
import { grossFromNet } from "@/lib/products/product-price";
import type { ProductDto } from "@/lib/products/types";

const headClass = "px-3 py-2.5 text-xs font-semibold text-ops-text-muted";
const cellClass = "px-3 py-2 text-[13.5px]";

// Escritorio: una fila por producto con los dos precios a la vista.
export const ProductsTable = ({ products, ...handlers }: ProductRowHandlers & { products: ProductDto[] }) => (
  <table className="w-full border-collapse text-sm">
    <thead>
      <tr className="text-left">
        <th className={`${headClass} pl-4`} scope="col">Producto</th>
        <th className={headClass} scope="col">Categoría</th>
        <th className={`${headClass} text-right`} scope="col">Sin IVA</th>
        <th className={`${headClass} text-right`} scope="col">Con IVA</th>
        <th className={headClass} scope="col">Proveedor</th>
        <th className={headClass} scope="col">Precio del</th>
        <th className={`${headClass} pr-4 text-right`} scope="col">Acciones</th>
      </tr>
    </thead>
    <tbody>
      {products.map((product) => (
        <tr className="border-t border-ops-border hover:bg-ops-canvas/60 dark:hover:bg-ops-surface-muted/50" key={product.id}>
          <th className="max-w-[340px] py-2 pr-3 pl-4 text-left font-normal" scope="row">
            <span className="block text-sm font-semibold text-ops-text">{product.name}</span>
            {product.presentation ? <span className="block text-[12.5px] text-ops-text-muted">{product.presentation}</span> : null}
          </th>
          <td className={`${cellClass} text-ops-text-muted`}>{product.category ?? "Sin categoría"}</td>
          <td className={`${cellClass} text-right font-semibold whitespace-nowrap tabular-nums text-ops-text`}>
            {formatPrice(product.netPrice)}
          </td>
          <td className={`${cellClass} text-right whitespace-nowrap tabular-nums text-ops-text`}>
            {formatPrice(grossFromNet(product.netPrice, product.ivaPercent))}
            {product.ivaPercent === 22 ? null : (
              <span className="block text-xs text-ops-text-muted">{product.ivaPercent ? `IVA ${product.ivaPercent} %` : "Exento"}</span>
            )}
          </td>
          <td className={`${cellClass} max-w-[180px]`}><ProductSupplier product={product} /></td>
          <td className={`${cellClass} whitespace-nowrap tabular-nums text-ops-text-muted`}>{formatPriceDate(product.priceCheckedAt)}</td>
          <td className="py-1.5 pr-3 pl-1"><ProductRowActions product={product} {...handlers} /></td>
        </tr>
      ))}
    </tbody>
  </table>
);
