import { formatPrice, formatPriceDate } from "@/components/products/product-format";
import { ProductRowActions, ProductSupplier, type ProductRowHandlers } from "@/components/products/product-row-actions";
import { grossFromNet } from "@/lib/products/product-price";
import type { ProductDto } from "@/lib/products/types";

// Celular: una tarjeta por producto.
export const ProductsCards = ({ products, ...handlers }: ProductRowHandlers & { products: ProductDto[] }) => (
  <ul className="flex flex-col">
    {products.map((product) => (
      <li className="flex flex-col gap-2.5 border-t border-ops-border px-4 py-3.5 first:border-t-0" key={product.id}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold text-ops-text">{product.name}</h3>
            <p className="text-[13px] text-ops-text-muted">
              {[product.presentation, product.category ?? "Sin categoría"].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="shrink-0 text-right tabular-nums">
            <p className="text-[15px] font-semibold text-ops-text">
              {formatPrice(product.netPrice)} <span className="text-xs font-normal text-ops-text-muted">sin IVA</span>
            </p>
            <p className="text-[13px] text-ops-text-muted">
              {formatPrice(grossFromNet(product.netPrice, product.ivaPercent))} con IVA
            </p>
          </div>
        </div>
        <div className="flex min-w-0 items-center justify-between gap-3 text-[13px]">
          <ProductSupplier product={product} />
          <span className="shrink-0 text-ops-text-muted tabular-nums">Precio del {formatPriceDate(product.priceCheckedAt)}</span>
        </div>
        <ProductRowActions labeled product={product} {...handlers} />
      </li>
    ))}
  </ul>
);
