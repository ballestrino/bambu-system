"use client";

import { parseMoneyInput } from "@/components/billing/billing-format";
import { opsFormControlClass, opsFormSelectTriggerClass } from "@/components/ops/shared/ops-form-dialog";
import { toPriceInputText } from "@/components/products/product-format";
import { ProductField } from "@/components/products/product-ui";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { grossFromNet, netFromGross, PRODUCT_IVA_RATES } from "@/lib/products/product-price";

// El precio como se escribió: `side` dice en cuál de los dos campos.
export type PriceDraft = { ivaPercent: number; side: "gross" | "net"; text: string };

// Sin IVA, que es lo que se guarda. null: vacío o ilegible.
export const draftNetPrice = ({ ivaPercent, side, text }: PriceDraft) => {
  const amount = parseMoneyInput(text);
  if (amount === null) return null;
  return side === "net" ? amount : netFromGross(amount, ivaPercent);
};

export const ProductPriceFields = ({ draft, onChange }: { draft: PriceDraft; onChange: (draft: PriceDraft) => void }) => {
  const net = draftNetPrice(draft);
  const textOf = (side: PriceDraft["side"]) => {
    if (draft.side === side) return draft.text;
    if (net === null) return "";
    return toPriceInputText(side === "net" ? net : grossFromNet(net, draft.ivaPercent));
  };
  const invalid = draft.text.trim() !== "" && !net;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {(["net", "gross"] as const).map((side) => (
          <ProductField key={side} label={side === "net" ? "Precio sin IVA ($)" : "Precio con IVA ($)"}>
            {(props) => (
              <Input
                {...props}
                aria-invalid={invalid && draft.side === side}
                autoComplete="off"
                className={`${opsFormControlClass} tabular-nums`}
                inputMode="decimal"
                onChange={(event) => onChange({ ...draft, side, text: event.target.value })}
                placeholder="0"
                value={textOf(side)}
              />
            )}
          </ProductField>
        ))}
        <ProductField className="col-span-2 sm:col-span-1" label="IVA">
          {(props) => (
            <Select onValueChange={(value) => onChange({ ...draft, ivaPercent: Number(value) })} value={String(draft.ivaPercent)}>
              <SelectTrigger {...props} className={opsFormSelectTriggerClass}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRODUCT_IVA_RATES.map((rate) => (
                  <SelectItem className="min-h-11 sm:min-h-9" key={rate} value={String(rate)}>
                    {rate ? `${rate} %` : "Exento"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </ProductField>
      </div>
      <p className={invalid ? "text-xs text-red-700 dark:text-red-300" : "text-xs text-ops-text-muted"}>
        {invalid ? "Escribí un precio mayor a 0, por ejemplo 187,70." : "Escribí cualquiera de los dos y el otro se calcula."}
      </p>
    </div>
  );
};
