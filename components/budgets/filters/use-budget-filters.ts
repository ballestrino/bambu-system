import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { getCookie, setCookie } from "@/lib/utils"

// Rangos en % de los dos porcentajes de ganancia.
export const MARGIN_RANGE_KEYS = ["minPriceMargin", "maxPriceMargin", "minCostMarkup", "maxCostMarkup"] as const
export type MarginRangeKey = (typeof MARGIN_RANGE_KEYS)[number]
const emptyMarginRanges = () => Object.fromEntries(MARGIN_RANGE_KEYS.map((key) => [key, ""])) as Record<MarginRangeKey, string>

export function useBudgetFilters() {
    const router = useRouter()
    const searchParams = useSearchParams()

    // Filter State
    const [startDate, setStartDate] = useState<Date | undefined>(
        searchParams.get("startDate") ? new Date(searchParams.get("startDate")!) : undefined
    )
    const [endDate, setEndDate] = useState<Date | undefined>(
        searchParams.get("endDate") ? new Date(searchParams.get("endDate")!) : undefined
    )
    const [hasProducts, setHasProducts] = useState<boolean | undefined>(
        searchParams.get("hasProducts") === "true" ? true : searchParams.get("hasProducts") === "false" ? false : undefined
    )

    // Prices
    const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "")
    const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "")
    const [minProfit, setMinProfit] = useState(searchParams.get("minProfit") || "")
    const [maxProfit, setMaxProfit] = useState(searchParams.get("maxProfit") || "")
    const [minNominalHour, setMinNominalHour] = useState(searchParams.get("minNominalHour") || "")
    const [maxNominalHour, setMaxNominalHour] = useState(searchParams.get("maxNominalHour") || "")
    const [marginRanges, setMarginRanges] = useState(() => {
        const ranges = emptyMarginRanges()
        MARGIN_RANGE_KEYS.forEach((key) => { ranges[key] = searchParams.get(key) || "" })
        return ranges
    })
    const setMarginRange = (key: MarginRangeKey, value: string) => setMarginRanges((current) => ({ ...current, [key]: value }))

    // Visits
    const [minVisits, setMinVisits] = useState(searchParams.get("minVisits") || "")
    const [maxVisits, setMaxVisits] = useState(searchParams.get("maxVisits") || "")
    const [minHoursPerVisit, setMinHoursPerVisit] = useState(searchParams.get("minHoursPerVisit") || "")
    const [maxHoursPerVisit, setMaxHoursPerVisit] = useState(searchParams.get("maxHoursPerVisit") || "")
    const [visitType, setVisitType] = useState<string>(searchParams.get("visitTypes") || "all")

    // Limit
    const [limit, setLimit] = useState<number>(() => {
        const paramLimit = searchParams.get("limit")
        if (paramLimit) return parseInt(paramLimit)
        
        const cookieLimit = getCookie("budget_limit")
        if (cookieLimit) return parseInt(cookieLimit)
        
        return 10
    })

    const applyFilters = () => {
        const params = new URLSearchParams(searchParams.toString())

        // Reset page on filter change
        params.set("page", "1")

        // Limit
        params.set("limit", limit.toString())
        setCookie("budget_limit", limit.toString())

        if (startDate) params.set("startDate", startDate.toISOString())
        else params.delete("startDate")

        if (endDate) params.set("endDate", endDate.toISOString())
        else params.delete("endDate")

        if (hasProducts !== undefined) params.set("hasProducts", String(hasProducts))
        else params.delete("hasProducts")

        if (minPrice) params.set("minPrice", minPrice)
        else params.delete("minPrice")
        if (maxPrice) params.set("maxPrice", maxPrice)
        else params.delete("maxPrice")

        if (minProfit) params.set("minProfit", minProfit)
        else params.delete("minProfit")
        if (maxProfit) params.set("maxProfit", maxProfit)
        else params.delete("maxProfit")

        MARGIN_RANGE_KEYS.forEach((key) => (marginRanges[key] ? params.set(key, marginRanges[key]) : params.delete(key)))

        if (minNominalHour) params.set("minNominalHour", minNominalHour)
        else params.delete("minNominalHour")
        if (maxNominalHour) params.set("maxNominalHour", maxNominalHour)
        else params.delete("maxNominalHour")

        if (minVisits) params.set("minVisits", minVisits)
        else params.delete("minVisits")
        if (maxVisits) params.set("maxVisits", maxVisits)
        else params.delete("maxVisits")

        if (minHoursPerVisit) params.set("minHoursPerVisit", minHoursPerVisit)
        else params.delete("minHoursPerVisit")
        if (maxHoursPerVisit) params.set("maxHoursPerVisit", maxHoursPerVisit)
        else params.delete("maxHoursPerVisit")

        if (visitType && visitType !== "all") params.set("visitTypes", visitType)
        else params.delete("visitTypes")

        router.push(`?${params.toString()}`)
    }

    const clearFilters = () => {
        setStartDate(undefined)
        setEndDate(undefined)
        setHasProducts(undefined)
        setMinPrice("")
        setMaxPrice("")
        setMinProfit("")
        setMaxProfit("")
        setMinNominalHour("")
        setMaxNominalHour("")
        setMarginRanges(emptyMarginRanges())
        setMinVisits("")
        setMaxVisits("")
        setMinHoursPerVisit("")
        setMaxHoursPerVisit("")
        setVisitType("all")
        setLimit(10)

        const params = new URLSearchParams()
        if (searchParams.get("query")) params.set("query", searchParams.get("query")!)
        params.set("limit", "10")
        setCookie("budget_limit", "10")

        router.push(`?${params.toString()}`)
    }

    return {
        startDate, setStartDate,
        endDate, setEndDate,
        hasProducts, setHasProducts,
        minPrice, setMinPrice,
        maxPrice, setMaxPrice,
        minProfit, setMinProfit,
        maxProfit, setMaxProfit,
        minNominalHour, setMinNominalHour,
        maxNominalHour, setMaxNominalHour,
        marginRanges, setMarginRange,
        minVisits, setMinVisits,
        maxVisits, setMaxVisits,
        minHoursPerVisit, setMinHoursPerVisit,
        maxHoursPerVisit, setMaxHoursPerVisit,
        visitType, setVisitType,
        limit, setLimit,
        applyFilters,
        clearFilters
    }
}
