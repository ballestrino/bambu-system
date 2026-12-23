import "server-only";

import { createProductPackage, updateProductPackage } from "@/actions/products/packages";
import { createProduct, updateProduct } from "@/actions/products/products";
import { getPackageUpdatedAt, getProductUpdatedAt } from "@/data/agent/products";
import { PACKAGE_STALE_MESSAGE, PRODUCT_STALE_MESSAGE, PRODUCTS_URL } from "@/lib/agent/catalog-proposals";
import type { ProposalResult } from "@/lib/agent/proposals";
import type { ParsedCatalogProposal } from "@/schemas/agent-proposals";

type Outcome = { ok: true; result: ProposalResult } | { ok: false; error: string };

const finish = (saved: { id: string } | { error: string }, label: string): Outcome =>
  "error" in saved
    ? { ok: false, error: `${saved.error}.` }
    : {
        ok: true,
        result: {
          label,
          url: PRODUCTS_URL,
          budgetId: null,
          slug: null,
          officialBudgetId: null,
          officialVersion: null,
          catalogId: saved.id,
        },
      };

// Confirmar una propuesta del catálogo: las acciones de la página de
// Productos, con su sesión, su validación y su chequeo de repetidos.
export const executeCatalogProposal = async (proposal: ParsedCatalogProposal): Promise<Outcome> => {
  const { baseUpdatedAt } = proposal.payload;
  if (proposal.kind === "SAVE_PRODUCT") {
    const { productId, values } = proposal.payload;
    if (!productId) return finish(await createProduct(values), values.name);
    const updatedAt = await getProductUpdatedAt(productId);
    if (updatedAt?.toISOString() !== baseUpdatedAt) return { ok: false, error: PRODUCT_STALE_MESSAGE };
    return finish(await updateProduct({ ...values, id: productId }), values.name);
  }
  const { packageId, values } = proposal.payload;
  if (!packageId) return finish(await createProductPackage(values), values.name);
  const updatedAt = await getPackageUpdatedAt(packageId);
  if (updatedAt?.toISOString() !== baseUpdatedAt) return { ok: false, error: PACKAGE_STALE_MESSAGE };
  return finish(await updateProductPackage({ ...values, id: packageId }), values.name);
};
