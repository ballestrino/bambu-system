"use server";

import { getProductCatalog } from "@/data/products";

// Lectura para los hooks del cliente; data/products.ts controla la sesión.
export const readProductCatalog = async () => getProductCatalog();
