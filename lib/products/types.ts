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
  // ISO. De cuándo es el precio: el día que se miró en el proveedor o que se
  // cargó o cambió a mano.
  priceCheckedAt: string | null;
  isDefault: boolean;
  // true: archivado. Fuera de archivedProducts solo aparece adentro de un paquete.
  archived?: boolean;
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

// products son los que se pueden usar; los archivados van aparte, para
// restaurarlos desde la página.
export type ProductCatalog = {
  products: ProductDto[];
  packages: ProductPackageDto[];
  archivedProducts?: ProductDto[];
};
