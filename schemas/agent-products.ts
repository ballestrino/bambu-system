import { z } from "zod";

import { MAX_PRODUCT_LINES } from "@/schemas/budget-lines";
import { PackageFieldsSchema, PackageIdSchema, ProductFieldsSchema, ProductIdSchema } from "@/schemas/products";

// El catálogo de productos en el agente: las entradas de sus tools (todo
// obligatorio y nullable, como las demás) y los payloads de sus propuestas.

const updatedAtSchema = z.iso.datetime().nullable();

// updatedAt de cuando se propuso: si cambió, la tarjeta ya no dice la verdad.
export const saveProductPayloadSchema = z.object({
  productId: ProductIdSchema.nullable(),
  baseUpdatedAt: updatedAtSchema,
  values: ProductFieldsSchema,
});

export const savePackagePayloadSchema = z.object({
  packageId: PackageIdSchema.nullable(),
  baseUpdatedAt: updatedAtSchema,
  values: PackageFieldsSchema,
});

const textField = (max: number, description: string) => z.string().trim().max(max).nullable().describe(description);

export const proposeSaveProductInputSchema = z.object({
  productId: ProductIdSchema.nullable().describe("product_id de searchProducts para cambiar uno; null crea uno nuevo"),
  name: textField(120, "Nombre, sin la presentación. Obligatorio al crear"),
  presentation: textField(80, 'Tamaño o envase ("5 L", "x 100"); "" la borra'),
  category: textField(60, '"" la borra'),
  supplier: textField(80, '"" lo borra'),
  supplierUrl: textField(500, 'Link del producto en el proveedor, con https://; "" lo borra'),
  price: z.number().positive().nullable().describe("Precio en $ como lo dijo el usuario. Obligatorio al crear"),
  priceIncludesIva: z
    .boolean()
    .nullable()
    .describe("Obligatorio con price: true si el precio dicho es con IVA. Si el usuario no lo dijo, preguntáselo"),
  ivaPercent: z.union([z.literal(22), z.literal(10), z.literal(0)]).nullable().describe("null es 22 al crear"),
});

export const proposeSavePackageInputSchema = z.object({
  packageId: PackageIdSchema.nullable().describe("package_id de searchProducts para cambiar uno; null crea uno nuevo"),
  name: textField(80, "Nombre del paquete. Obligatorio al crear"),
  description: textField(300, '"" la borra'),
  items: z
    .array(z.object({ productId: ProductIdSchema, quantity: z.number().positive() }))
    .max(MAX_PRODUCT_LINES)
    .nullable()
    .describe("Lista completa que queda, con product_id de searchProducts. Obligatoria al crear"),
});

export type ProposeSaveProductInput = z.infer<typeof proposeSaveProductInputSchema>;
export type ProposeSavePackageInput = z.infer<typeof proposeSavePackageInputSchema>;

export const convertNominalHourInputSchema = z.object({
  amount: z.number().positive().describe("La hora en $"),
  from: z.enum(["take_home", "nominal"]).describe("take_home: lo que cobra en mano; nominal: la hora nominal"),
  personalPercent: z.number().min(0).max(99).nullable().describe("Aportes personales en %; null es 18,1"),
});
