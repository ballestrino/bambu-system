"use server";

import { Prisma } from "@prisma/client";

import { getBudgetAdminSession } from "@/lib/budget-admin";
import { db } from "@/lib/db";
import {
  PackageFieldsSchema,
  PackageIdSchema,
  UpdatePackageSchema,
  type PackageFieldsInput,
  type UpdatePackageInput,
} from "@/schemas/products";

const DUPLICATED = "Ya hay un paquete con ese nombre";
const NOT_FOUND = "No encontramos ese paquete";

const hasTwin = async (name: string, exceptId?: string) =>
  Boolean(
    await db.productPackage.findFirst({
      where: { id: exceptId ? { not: exceptId } : undefined, name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    })
  );

// Los productos nuevos tienen que existir y estar sin archivar. Los que el
// paquete ya tenía quedan aunque después se hayan archivado.
const findUnavailable = async (productIds: string[], alreadyIn: string[] = []) => {
  const added = productIds.filter((id) => !alreadyIn.includes(id));
  const available = await db.product.count({ where: { id: { in: added }, archivedAt: null } });
  return available < added.length ? "Un producto del paquete ya no está en el catálogo. Sacalo y volvé a guardar" : null;
};

const toRows = (items: { productId: string; quantity: number }[]) =>
  items.map((item, position) => ({ ...item, position }));

const failure = (error: unknown, fallback: string) => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return { error: DUPLICATED };
    if (error.code === "P2025") return { error: NOT_FOUND };
  }
  console.error("Error in product package action:", error);
  return { error: fallback };
};

export const createProductPackage = async (values: PackageFieldsInput) => {
  const admin = await getBudgetAdminSession();
  if ("error" in admin) return { error: admin.error };

  const parsed = PackageFieldsSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };

  const { items, ...fields } = parsed.data;
  try {
    if (await hasTwin(fields.name)) return { error: DUPLICATED };
    const unavailable = await findUnavailable(items.map((item) => item.productId));
    if (unavailable) return { error: unavailable };

    const { id } = await db.productPackage.create({
      data: { ...fields, updatedById: admin.session.user.id, items: { create: toRows(items) } },
      select: { id: true },
    });
    return { id };
  } catch (error) {
    return failure(error, "No se pudo guardar el paquete");
  }
};

export const updateProductPackage = async (values: UpdatePackageInput) => {
  const admin = await getBudgetAdminSession();
  if ("error" in admin) return { error: admin.error };

  const parsed = UpdatePackageSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };

  const { id, items, ...fields } = parsed.data;
  try {
    const current = await db.productPackage.findUnique({ where: { id }, select: { items: { select: { productId: true } } } });
    if (!current) return { error: NOT_FOUND };
    if (await hasTwin(fields.name, id)) return { error: DUPLICATED };
    const unavailable = await findUnavailable(
      items.map((item) => item.productId),
      current.items.map((item) => item.productId)
    );
    if (unavailable) return { error: unavailable };

    await db.productPackage.update({
      where: { id },
      data: { ...fields, updatedById: admin.session.user.id, items: { deleteMany: {}, create: toRows(items) } },
    });
    return { id };
  } catch (error) {
    return failure(error, "No se pudo guardar el paquete");
  }
};

// Los presupuestos guardan copia de los productos: borrar el paquete no los toca.
export const deleteProductPackage = async (packageId: string) => {
  const admin = await getBudgetAdminSession();
  if ("error" in admin) return { error: admin.error };

  const parsed = PackageIdSchema.safeParse(packageId);
  if (!parsed.success) return { error: "Paquete inválido" };

  try {
    await db.productPackage.delete({ where: { id: parsed.data } });
    return { id: parsed.data };
  } catch (error) {
    return failure(error, "No se pudo borrar el paquete");
  }
};
