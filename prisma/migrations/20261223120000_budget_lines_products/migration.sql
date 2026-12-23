-- Presupuestos por líneas (83, 84 y 86). Aditiva: las opciones guardadas quedan
-- con el equipo principal solo y con el transporte y los productos en su número
-- suelto (NULL); ningún precio cambia.
ALTER TABLE "BudgetOption" ADD COLUMN "team" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "BudgetOption" ADD COLUMN "transport_items" JSONB;
ALTER TABLE "BudgetOption" ADD COLUMN "product_items" JSONB;

-- Catálogo de productos y paquetes (85).
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "presentation" TEXT,
    "category" TEXT,
    "supplier" TEXT,
    "supplierUrl" TEXT,
    "netPrice" DECIMAL(14,2) NOT NULL,
    "ivaPercent" DECIMAL(5,2) NOT NULL DEFAULT 22,
    "priceCheckedAt" TIMESTAMP(3),
    "defaultKey" TEXT,
    "archivedAt" TIMESTAMP(3),
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProductPackage" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductPackage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProductPackageItem" (
    "id" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" DECIMAL(10,3) NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "ProductPackageItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Product_defaultKey_key" ON "Product"("defaultKey");
CREATE INDEX "Product_archivedAt_name_idx" ON "Product"("archivedAt", "name");
CREATE UNIQUE INDEX "ProductPackage_name_key" ON "ProductPackage"("name");
CREATE UNIQUE INDEX "ProductPackageItem_packageId_productId_key" ON "ProductPackageItem"("packageId", "productId");
CREATE INDEX "ProductPackageItem_productId_idx" ON "ProductPackageItem"("productId");

ALTER TABLE "ProductPackageItem" ADD CONSTRAINT "ProductPackageItem_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "ProductPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductPackageItem" ADD CONSTRAINT "ProductPackageItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
