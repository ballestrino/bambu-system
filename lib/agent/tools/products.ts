import "server-only";

import { tool } from "ai";

import { getPackageUpdatedAt, getProductUpdatedAt } from "@/data/agent/products";
import { getProductCatalog } from "@/data/products";
import { buildSavePackageProposal, buildSaveProductProposal } from "@/lib/agent/catalog-proposals";
import { addToolGrounding } from "@/lib/agent/grounding";
import { searchCatalog } from "@/lib/agent/product-search";
import type { AgentToolContext } from "@/lib/agent/tools/context";
import { saveProposal } from "@/lib/agent/tools/proposals";
import { runTool, toolError, toolOk } from "@/lib/agent/tool-result";
import { proposeSavePackageInputSchema, proposeSaveProductInputSchema } from "@/schemas/agent-products";
import { searchProductsInputSchema } from "@/schemas/agent-tools";

// El catálogo de productos: buscar es libre; crear o cambiar es una propuesta
// que se confirma en su tarjeta. Archivar y borrar van en la página.
export const createProductTools = (ctx: AgentToolContext) => ({
  searchProducts: tool({
    description:
      "Busca productos y paquetes del catálogo de limpieza con su precio sin IVA (costo, se puede citar). Para usarlos en un presupuesto copiá las filas a product_items con su cantidad; de un paquete, todos sus items con su package_name.",
    inputSchema: searchProductsInputSchema,
    execute: (input) =>
      runTool("searchProducts", async () => {
        const catalog = await getProductCatalog();
        if ("error" in catalog) return toolError("read_failed", catalog.error);
        const found = searchCatalog(catalog, input.query);
        addToolGrounding(ctx.grounding, found.grounding);
        return toolOk({ card: "list" as const, kind: "products" as const, ...found });
      }),
  }),

  proposeSaveProduct: tool({
    description:
      "Prepara crear un producto del catálogo o cambiar uno (precio, nombre, presentación, categoría, proveedor) para que el usuario lo confirme en una tarjeta: no guarda nada. Buscalo antes con searchProducts: si ya está, mandá su productId y solo lo que cambia, con el resto en null. Los presupuestos ya guardados no cambian.",
    inputSchema: proposeSaveProductInputSchema,
    execute: (input, { toolCallId }) =>
      runTool("proposeSaveProduct", async () => {
        const catalog = await getProductCatalog();
        if ("error" in catalog) return toolError("read_failed", catalog.error);
        const baseUpdatedAt = input.productId ? await getProductUpdatedAt(input.productId) : null;
        const built = buildSaveProductProposal({ baseUpdatedAt, input, products: catalog.products });
        if (!built.ok) return toolError(built.code, built.message);
        return saveProposal(ctx, toolCallId, built);
      }),
  }),

  proposeSavePackage: tool({
    description:
      "Prepara crear un paquete de productos del catálogo o cambiar uno (nombre, descripción, productos y cantidades) para que el usuario lo confirme en una tarjeta: no guarda nada. Los ids salen de searchProducts. Un producto que no está en el catálogo se propone antes con proposeSaveProduct y tiene que estar confirmado.",
    inputSchema: proposeSavePackageInputSchema,
    execute: (input, { toolCallId }) =>
      runTool("proposeSavePackage", async () => {
        const catalog = await getProductCatalog();
        if ("error" in catalog) return toolError("read_failed", catalog.error);
        const baseUpdatedAt = input.packageId ? await getPackageUpdatedAt(input.packageId) : null;
        const built = buildSavePackageProposal({ baseUpdatedAt, catalog, input });
        if (!built.ok) return toolError(built.code, built.message);
        return saveProposal(ctx, toolCallId, built);
      }),
  }),
});
