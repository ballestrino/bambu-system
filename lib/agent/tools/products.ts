import "server-only";

import { tool } from "ai";

import { getProductCatalog } from "@/data/products";
import { addToolGrounding } from "@/lib/agent/grounding";
import { searchCatalog } from "@/lib/agent/product-search";
import type { AgentToolContext } from "@/lib/agent/tools/context";
import { runTool, toolError, toolOk } from "@/lib/agent/tool-result";
import { searchProductsInputSchema } from "@/schemas/agent-tools";

// El catálogo de productos, solo lectura: se edita en su página.
export const createProductTools = (ctx: AgentToolContext) => ({
  searchProducts: tool({
    description:
      "Busca productos y paquetes del catálogo de limpieza con su precio sin IVA (costo, se puede citar). Para usarlos en un presupuesto copiá las filas a product_items con su cantidad; de un paquete, todos sus items con su package_name. No cambia el catálogo.",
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
});
