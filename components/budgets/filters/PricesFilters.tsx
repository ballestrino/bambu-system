import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { MarginRangeKey } from "./use-budget-filters"

interface PricesFiltersProps {
    minPrice: string
    setMinPrice: (val: string) => void
    maxPrice: string
    setMaxPrice: (val: string) => void
    minProfit: string
    setMinProfit: (val: string) => void
    maxProfit: string
    setMaxProfit: (val: string) => void
    minNominalHour: string
    setMinNominalHour: (val: string) => void
    maxNominalHour: string
    setMaxNominalHour: (val: string) => void
    marginRanges: Record<MarginRangeKey, string>
    setMarginRange: (key: MarginRangeKey, value: string) => void
}

const MARGIN_RANGES = [
    { label: "Margen sobre precio (%)", min: "minPriceMargin", max: "maxPriceMargin" },
    { label: "Recargo sobre costo (%)", min: "minCostMarkup", max: "maxCostMarkup" },
] as const

export function PricesFilters({
    minPrice,
    setMinPrice,
    maxPrice,
    setMaxPrice,
    minProfit,
    setMinProfit,
    maxProfit,
    setMaxProfit,
    minNominalHour,
    setMinNominalHour,
    maxNominalHour,
    setMaxNominalHour,
    marginRanges,
    setMarginRange,
}: PricesFiltersProps) {
    return (
        <div className="space-y-4 animate-in fade-in-50 duration-300">
            <div className="grid gap-2">
                <Label>Precio Final</Label>
                <div className="flex items-center gap-2">
                    <Input
                        placeholder="Min"
                        type="number"
                        value={minPrice}
                        onChange={(e) => setMinPrice(e.target.value)}
                        className="h-8"
                    />
                    <span className="text-muted-foreground">-</span>
                    <Input
                        placeholder="Max"
                        type="number"
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(e.target.value)}
                        className="h-8"
                    />
                </div>
            </div>

            <div className="grid gap-2">
                <Label>Ganancia ($)</Label>
                <div className="flex items-center gap-2">
                    <Input
                        placeholder="Min"
                        type="number"
                        value={minProfit}
                        onChange={(e) => setMinProfit(e.target.value)}
                        className="h-8"
                    />
                    <span className="text-muted-foreground">-</span>
                    <Input
                        placeholder="Max"
                        type="number"
                        value={maxProfit}
                        onChange={(e) => setMaxProfit(e.target.value)}
                        className="h-8"
                    />
                </div>
            </div>

            {MARGIN_RANGES.map((range) => (
                <div className="grid gap-2" key={range.label}>
                    <Label>{range.label}</Label>
                    <div className="flex items-center gap-2">
                        <Input placeholder="Min" type="number" value={marginRanges[range.min]} onChange={(e) => setMarginRange(range.min, e.target.value)} className="h-8" />
                        <span className="text-muted-foreground">-</span>
                        <Input placeholder="Max" type="number" value={marginRanges[range.max]} onChange={(e) => setMarginRange(range.max, e.target.value)} className="h-8" />
                    </div>
                </div>
            ))}

            <div className="grid gap-2">
                <Label>Hora Nominal</Label>
                <div className="flex items-center gap-2">
                    <Input
                        placeholder="Min"
                        type="number"
                        value={minNominalHour}
                        onChange={(e) => setMinNominalHour(e.target.value)}
                        className="h-8"
                    />
                    <span className="text-muted-foreground">-</span>
                    <Input
                        placeholder="Max"
                        type="number"
                        value={maxNominalHour}
                        onChange={(e) => setMaxNominalHour(e.target.value)}
                        className="h-8"
                    />
                </div>
            </div>
        </div>
    )
}
