import "server-only";

import { db } from "@/lib/db";

// Cuándo se tocó por última vez un producto o un paquete: una propuesta vale
// mientras no cambie. null: ya no está (un producto archivado tampoco).
export const getProductUpdatedAt = async (id: string) =>
  (await db.product.findFirst({ where: { id, archivedAt: null }, select: { updatedAt: true } }))?.updatedAt ?? null;

export const getPackageUpdatedAt = async (id: string) =>
  (await db.productPackage.findUnique({ where: { id }, select: { updatedAt: true } }))?.updatedAt ?? null;
