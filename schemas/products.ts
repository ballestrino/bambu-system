import * as z from "zod";

import { MAX_PRODUCT_LINES } from "@/schemas/budget-lines";
import { PRODUCT_IVA_RATES, roundMoney, roundQuantity } from "@/lib/products/product-price";

// Los largos de nombre, presentación y paquete son los de una línea de
// presupuesto (BudgetProductItemSchema): lo del catálogo se copia ahí.
const optionalText = (max: number, message: string) =>
  z.string().trim().max(max, message).nullish().transform((value) => value || null);

export const ProductIdSchema = z.string().min(1, "Producto inválido").max(40, "Producto inválido");

const isWebUrl = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

export const ProductFieldsSchema = z.object({
  name: z.string().trim().min(1, "Poné el nombre del producto").max(120, "El nombre puede tener hasta 120 caracteres"),
  presentation: optionalText(80, "La presentación puede tener hasta 80 caracteres"),
  category: optionalText(60, "La categoría puede tener hasta 60 caracteres"),
  supplier: optionalText(80, "El proveedor puede tener hasta 80 caracteres"),
  supplierUrl: optionalText(500, "El link es muy largo").refine((value) => value === null || isWebUrl(value), {
    message: "El link tiene que empezar con https://",
  }),
  // Sin IVA. La pantalla convierte si se escribió con IVA.
  netPrice: z
    .number("Poné el precio")
    .max(10_000_000, "El precio es muy alto")
    .transform(roundMoney)
    .refine((value) => value > 0, { message: "El precio tiene que ser mayor a 0" }),
  ivaPercent: z.number().refine((value) => (PRODUCT_IVA_RATES as readonly number[]).includes(value), { message: "IVA inválido" }),
});

export const UpdateProductSchema = ProductFieldsSchema.extend({ id: ProductIdSchema });

export const ArchiveProductSchema = z.object({ id: ProductIdSchema, archived: z.boolean() });

export const PackageIdSchema = z.string().min(1, "Paquete inválido").max(40, "Paquete inválido");

export const PackageFieldsSchema = z.object({
  name: z.string().trim().min(1, "Poné el nombre del paquete").max(80, "El nombre puede tener hasta 80 caracteres"),
  description: optionalText(300, "La descripción puede tener hasta 300 caracteres"),
  items: z
    .array(
      z.object({
        productId: ProductIdSchema,
        quantity: z
          .number("Poné la cantidad")
          .max(10_000, "La cantidad es muy alta")
          .transform(roundQuantity)
          .refine((value) => value > 0, { message: "La cantidad tiene que ser mayor a 0" }),
      })
    )
    .min(1, "Agregá al menos un producto")
    .max(MAX_PRODUCT_LINES, `Un paquete puede tener hasta ${MAX_PRODUCT_LINES} productos`)
    .refine((items) => new Set(items.map((item) => item.productId)).size === items.length, {
      message: "Hay un producto repetido: dejalo una vez y cambiá la cantidad",
    }),
});

export const UpdatePackageSchema = PackageFieldsSchema.extend({ id: PackageIdSchema });

export type ProductFieldsInput = z.input<typeof ProductFieldsSchema>;
export type UpdateProductInput = z.input<typeof UpdateProductSchema>;
export type ArchiveProductInput = z.input<typeof ArchiveProductSchema>;
export type PackageFieldsInput = z.input<typeof PackageFieldsSchema>;
export type UpdatePackageInput = z.input<typeof UpdatePackageSchema>;
