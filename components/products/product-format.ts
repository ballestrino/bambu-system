import { DEFAULT_OPS_TIMEZONE } from "@/lib/ops/timezone";
import type { ProductDto } from "@/lib/products/types";

const whole = new Intl.NumberFormat("es-UY", { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("es-UY", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const quantity = new Intl.NumberFormat("es-UY", { maximumFractionDigits: 3 });
const day = new Intl.DateTimeFormat("es-UY", {
  day: "2-digit",
  month: "2-digit",
  timeZone: DEFAULT_OPS_TIMEZONE,
  year: "numeric",
});

export const formatPrice = (amount: number) => `$ ${(Number.isInteger(amount) ? whole : cents).format(amount)}`;

export const formatQuantity = (value: number) => quantity.format(value);

export const formatPriceDate = (iso: string | null) => (iso ? day.format(new Date(iso)) : "Sin fecha");

// Para escribir en un campo: coma decimal y sin separador de miles, que los
// lectores de números entienden igual.
export const toInputText = (value: number) => String(value).replace(".", ",");
export const toPriceInputText = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(2).replace(".", ","));

export const productTitle = (product: Pick<ProductDto, "name" | "presentation">) =>
  product.presentation ? `${product.name}, ${product.presentation}` : product.name;
