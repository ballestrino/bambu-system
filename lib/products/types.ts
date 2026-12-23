// El catálogo de productos como lo ven la página y los presupuestos. Los
// precios van sin IVA, en pesos.
export type ProductDto = {
  id: string;
  name: string;
  presentation: string | null;
  category: string | null;
  supplier: string | null;
  supplierUrl: string | null;
  netPrice: number;
  ivaPercent: number;
  // ISO. Cuándo se miró el precio en el proveedor; null si se cargó a mano.
  priceCheckedAt: string | null;
  isDefault: boolean;
};

export type ProductPackageItemDto = { quantity: number; product: ProductDto };

export type ProductPackageDto = {
  id: string;
  name: string;
  description: string | null;
  items: ProductPackageItemDto[];
  // Suma de cantidad × precio sin IVA.
  netTotal: number;
};

export type ProductCatalog = { products: ProductDto[]; packages: ProductPackageDto[] };
