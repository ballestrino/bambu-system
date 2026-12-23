"use server";

import { getBudgetAdminSession } from "@/lib/budget-admin";
import { db } from "@/lib/db";
import {
  ArchiveProductSchema,
  ProductFieldsSchema,
  UpdateProductSchema,
  type ArchiveProductInput,
  type ProductFieldsInput,
  type UpdateProductInput,
} from "@/schemas/products";

const DUPLICATED = "Ya hay un producto con ese nombre y esa presentación";

// Entre los no archivados: dos iguales no se distinguen al armar un paquete.
const hasTwin = async (name: string, presentation: string | null, exceptId?: string) =>
  Boolean(
    await db.product.findFirst({
      where: {
        archivedAt: null,
        id: exceptId ? { not: exceptId } : undefined,
        name: { equals: name, mode: "insensitive" },
        presentation: presentation === null ? null : { equals: presentation, mode: "insensitive" },
      },
      select: { id: true },
    })
  );

export const createProduct = async (values: ProductFieldsInput) => {
  const admin = await getBudgetAdminSession();
  if ("error" in admin) return { error: admin.error };

  const parsed = ProductFieldsSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };

  try {
    if (await hasTwin(parsed.data.name, parsed.data.presentation)) return { error: DUPLICATED };
    const { id } = await db.product.create({
      data: { ...parsed.data, priceCheckedAt: new Date(), updatedById: admin.session.user.id },
      select: { id: true },
    });
    return { id };
  } catch (error) {
    console.error("Error creating product:", error);
    return { error: "No se pudo guardar el producto" };
  }
};

export const updateProduct = async (values: UpdateProductInput) => {
  const admin = await getBudgetAdminSession();
  if ("error" in admin) return { error: admin.error };

  const parsed = UpdateProductSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };

  const { id, ...fields } = parsed.data;
  try {
    const current = await db.product.findUnique({ where: { id }, select: { archivedAt: true, netPrice: true } });
    if (!current || current.archivedAt) return { error: "Ese producto ya no está en el catálogo" };
    if (await hasTwin(fields.name, fields.presentation, id)) return { error: DUPLICATED };

    // Corregir el nombre no hace más nuevo al precio: la fecha cambia con él.
    const priceChanged = Number(current.netPrice) !== fields.netPrice;
    await db.product.update({
      where: { id },
      data: { ...fields, updatedById: admin.session.user.id, ...(priceChanged ? { priceCheckedAt: new Date() } : {}) },
    });
    return { id };
  } catch (error) {
    console.error("Error updating product:", error);
    return { error: "No se pudo guardar el producto" };
  }
};

// Un producto no se borra: los paquetes lo siguen nombrando.
export const setProductArchived = async (values: ArchiveProductInput) => {
  const admin = await getBudgetAdminSession();
  if ("error" in admin) return { error: admin.error };

  const parsed = ArchiveProductSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };

  const { archived, id } = parsed.data;
  try {
    const product = await db.product.findUnique({ where: { id }, select: { name: true, presentation: true } });
    if (!product) return { error: "No encontramos ese producto" };
    if (!archived && (await hasTwin(product.name, product.presentation, id))) return { error: DUPLICATED };

    await db.product.update({
      where: { id },
      data: { archivedAt: archived ? new Date() : null, updatedById: admin.session.user.id },
    });
    return { id };
  } catch (error) {
    console.error("Error archiving product:", error);
    return { error: archived ? "No se pudo archivar el producto" : "No se pudo restaurar el producto" };
  }
};
