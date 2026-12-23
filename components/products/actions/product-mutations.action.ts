import { createProductPackage, deleteProductPackage, updateProductPackage } from "@/actions/products/packages";
import { createProduct, setProductArchived, updateProduct } from "@/actions/products/products";
import ValidationError from "@/instances/validation-error";
import type { ArchiveProductInput, PackageFieldsInput, ProductFieldsInput } from "@/schemas/products";

type ActionResult = { id: string } | { error: string };

const unwrap = (result: ActionResult) => {
  if ("error" in result) throw new ValidationError(result.error);
  return result.id;
};

// Con id edita; sin id crea.
export const saveProductAction = async ({ id, ...fields }: ProductFieldsInput & { id?: string }) =>
  unwrap(id ? await updateProduct({ id, ...fields }) : await createProduct(fields));

export const archiveProductAction = async (input: ArchiveProductInput) => unwrap(await setProductArchived(input));

export const savePackageAction = async ({ id, ...fields }: PackageFieldsInput & { id?: string }) =>
  unwrap(id ? await updateProductPackage({ id, ...fields }) : await createProductPackage(fields));

export const deletePackageAction = async (packageId: string) => unwrap(await deleteProductPackage(packageId));
