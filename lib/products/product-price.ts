import type { ProductPackageItemDto } from "@/lib/products/types";

// Precios del catálogo: se guardan sin IVA y se pueden escribir de las dos formas.
export const PRODUCT_IVA_RATES = [22, 10, 0] as const;

const round = (value: number, decimals: number) => {
  const factor = 10 ** decimals;
  return Math.round(Number((value * factor).toPrecision(12))) / factor;
};

export const roundMoney = (value: number) => round(value, 2);
export const roundQuantity = (value: number) => round(value, 3);

export const netFromGross = (gross: number, ivaPercent: number) => roundMoney(gross / (1 + ivaPercent / 100));

// El sin IVA guardado tiene dos decimales y al volver puede faltar un centavo
// ($ 229 daría $ 228,99): si un precio entero da ese mismo sin IVA, es ese.
export const grossFromNet = (net: number, ivaPercent: number) => {
  const gross = net * (1 + ivaPercent / 100);
  const whole = Math.round(gross);
  return Math.abs(whole - gross) < 0.01 && netFromGross(whole, ivaPercent) === roundMoney(net) ? whole : roundMoney(gross);
};

type PricedLine = { quantity: number; product: Pick<ProductPackageItemDto["product"], "ivaPercent" | "netPrice"> };

export const packageTotals = (lines: PricedLine[]) => ({
  net: roundMoney(lines.reduce((total, { product, quantity }) => total + quantity * product.netPrice, 0)),
  gross: roundMoney(
    lines.reduce((total, { product, quantity }) => total + quantity * grossFromNet(product.netPrice, product.ivaPercent), 0)
  ),
});

// "1,5", "1.5" o "0,250" → número. En una cantidad el punto es decimal, nunca
// de miles. null si no se entiende.
export const parseQuantity = (text: string) => {
  const clean = text.trim().replace(",", ".");
  return /^(\d+(\.\d{1,3})?|\.\d{1,3})$/.test(clean) ? Number(clean) : null;
};
