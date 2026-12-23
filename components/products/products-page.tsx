"use client";

import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { opsSurface } from "@/components/ops/shared/ops-theme";
import { OpsViewTabs } from "@/components/ops/shared/ops-view-tabs";
import { ConfirmDialog, type Confirmation } from "@/components/products/confirm-dialog";
import { useProductCatalog } from "@/components/products/hooks/use-product-catalog";
import { mutationMessage, useProductMutations } from "@/components/products/hooks/use-product-mutations";
import { PackageFormDialog } from "@/components/products/package-form-dialog";
import { PackagesView } from "@/components/products/packages-view";
import { ProductFormDialog } from "@/components/products/product-form-dialog";
import { productTitle } from "@/components/products/product-format";
import { listCategories, NO_CATEGORY, packagesWith } from "@/components/products/product-list-model";
import { outlineButton, primaryButton, StateMessage } from "@/components/products/product-ui";
import { ProductsLoading } from "@/components/products/products-loading";
import { ProductsView } from "@/components/products/products-view";
import { TabsContent } from "@/components/ui/tabs";
import type { ProductDto, ProductPackageDto } from "@/lib/products/types";

type View = "products" | "packages";

// Productos (85): el catálogo con sus precios y los paquetes. La vista va en la
// URL (?view=packages).
export const ProductsPage = () => {
  const pathname = usePathname();
  const view: View = useSearchParams().get("view") === "packages" ? "packages" : "products";
  const { data: catalog, isError, refetch } = useProductCatalog();
  const { archiveProduct, deletePackage } = useProductMutations();
  const [productForm, setProductForm] = useState<{ open: boolean; product?: ProductDto }>({ open: false });
  const [packageForm, setPackageForm] = useState<{ open: boolean; productPackage?: ProductPackageDto }>({ open: false });
  const [confirm, setConfirm] = useState<{ confirmation: Confirmation | null; open: boolean }>({ confirmation: null, open: false });

  const ask = (confirmation: Confirmation) => setConfirm({ confirmation, open: true });
  const createProduct = () => setProductForm({ open: true });
  const createPackage = () => setPackageForm({ open: true });

  const restore = (product: ProductDto) =>
    archiveProduct.mutate(
      { archived: false, id: product.id },
      { onError: (error) => toast.error(mutationMessage(error)), onSuccess: () => toast.success(`${product.name} volvió al catálogo`) }
    );

  const askArchive = (product: ProductDto) => {
    const used = packagesWith(catalog?.packages ?? [], product.id).map((item) => item.name);
    ask({
      confirmLabel: "Archivar",
      description: `${used.length ? `Sigue en ${used.length === 1 ? "el paquete" : "los paquetes"} ${used.join(", ")}. ` : ""}Deja de aparecer para elegirlo, los presupuestos guardados no cambian y lo podés restaurar desde Archivados.`,
      onConfirm: () => archiveProduct.mutateAsync({ archived: true, id: product.id }),
      title: `¿Archivar ${productTitle(product)}?`,
    });
  };

  const askDelete = (productPackage: ProductPackageDto) =>
    ask({
      confirmLabel: "Borrar paquete",
      description: "No se puede deshacer. Los productos quedan en el catálogo y los presupuestos que ya lo usaron no cambian.",
      onConfirm: () => deletePackage.mutateAsync(productPackage.id),
      title: `¿Borrar el paquete ${productPackage.name}?`,
    });

  return (
    <div className="@container/products container flex w-full flex-col gap-5 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold text-ops-bamboo-strong">Precios</span>
          <h1 className="text-[28px] leading-[1.15] font-semibold tracking-tight text-ops-text">Productos</h1>
        </div>
        <button className={primaryButton} disabled={!catalog} onClick={view === "products" ? createProduct : createPackage} type="button">
          <Plus className="size-4" />
          {view === "products" ? "Nuevo producto" : "Nuevo paquete"}
        </button>
      </header>

      {catalog ? (
        <OpsViewTabs<View>
          label="Vista"
          // Sin pasar por el router: cambiar de vista no vuelve a pedir la página.
          onValueChange={(next) => window.history.replaceState(null, "", next === "packages" ? `${pathname}?view=packages` : pathname)}
          value={view}
          views={[
            { count: catalog.products.length, id: "products", label: "Productos" },
            { count: catalog.packages.length, id: "packages", label: "Paquetes" },
          ]}
        >
          <TabsContent value="products">
            <ProductsView
              catalog={catalog}
              onArchive={askArchive}
              onCreate={createProduct}
              onEdit={(product) => setProductForm({ open: true, product })}
              onRestore={restore}
              restoringId={archiveProduct.isPending ? archiveProduct.variables.id : undefined}
            />
          </TabsContent>
          <TabsContent value="packages">
            <PackagesView
              onCreate={createPackage}
              onDelete={askDelete}
              onEdit={(productPackage) => setPackageForm({ open: true, productPackage })}
              packages={catalog.packages}
            />
          </TabsContent>
        </OpsViewTabs>
      ) : isError ? (
        <div className={opsSurface.panel}>
          <StateMessage
            action={<button className={outlineButton} onClick={() => void refetch()} type="button">Reintentar</button>}
            description="Revisá la conexión y volvé a intentar."
            title="No pudimos cargar los productos"
          />
        </div>
      ) : (
        <ProductsLoading />
      )}

      <ProductFormDialog
        {...productForm}
        categories={listCategories(catalog?.products ?? []).filter(({ value }) => value !== NO_CATEGORY).map(({ value }) => value)}
        onClose={() => setProductForm((current) => ({ ...current, open: false }))}
      />
      <PackageFormDialog
        {...packageForm}
        onClose={() => setPackageForm((current) => ({ ...current, open: false }))}
        products={catalog?.products ?? []}
      />
      <ConfirmDialog {...confirm} onClose={() => setConfirm((current) => ({ ...current, open: false }))} />
    </div>
  );
};
