"use client";

import { useForm, FormProvider } from "react-hook-form";
import { BudgetPreview } from "@/components/budgets/create-budget/BudgetPreview";
import { BudgetFormValues, defaultBudgetValues } from "@/schemas/BudgetSchema";
import { useEffect, useMemo, useState } from "react";
import type { BudgetOption } from "@prisma/client";
import { readBudgetExtras } from "@/lib/budget-extras";
import { readProductItems, readTransportItems } from "@/lib/budget-lines";
import { readBudgetTeam } from "@/lib/budget-team";

interface BudgetPreviewWrapperProps {
    budget: {
        budgetOptions?: BudgetOption[];
    };
}

export const BudgetPreviewWrapper = ({ budget }: BudgetPreviewWrapperProps) => {
    // Determine the options to load.
    // If we have options, we try to find the one with products first, or default to the first one.
    const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

    const optionsList = useMemo(() => budget.budgetOptions || [], [budget.budgetOptions]);
    const defaultOption = useMemo(
        () => optionsList.find((option) => option.has_products) || optionsList[0],
        [optionsList]
    );
    const selectedOption = optionsList.find((option) => option.id === selectedOptionId);
    const activeOption = selectedOption || defaultOption;

    // Map DB values to Form Values
    const defaultValues: BudgetFormValues = {
        ...defaultBudgetValues,
        ...(activeOption || {}),
        extras: readBudgetExtras(activeOption?.extras),
        team: readBudgetTeam(activeOption?.team),
        transport_items: readTransportItems(activeOption?.transport_items),
        product_items: readProductItems(activeOption?.product_items),
        // Ensure enums and types match exactly if needed
    };

    const form = useForm<BudgetFormValues>({
        defaultValues,
        mode: "onChange"
    });

    // Update form when active option changes
    useEffect(() => {
        if (activeOption) {
            form.reset({
                ...defaultBudgetValues,
                ...activeOption,
                extras: readBudgetExtras(activeOption.extras),
                team: readBudgetTeam(activeOption.team),
                transport_items: readTransportItems(activeOption.transport_items),
                product_items: readProductItems(activeOption.product_items),
            });
        }
    }, [activeOption, form]);

    if (!activeOption) return null;

    return (
        <div className="space-y-6">
            {/* Option Switcher */}
            {optionsList.length > 1 && (
                <div className="flex justify-center">
                    <div className="bg-muted p-1 rounded-lg inline-flex">
                        {optionsList.map((option) => (
                            <button
                                key={option.id}
                                onClick={() => setSelectedOptionId(option.id)}
                                className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${selectedOptionId === option.id
                                    ? "bg-background text-foreground shadow-sm"
                                    : "text-muted-foreground hover:text-foreground"
                                    }`}
                            >
                                {option.has_products ? "Con Productos" : "Sin Productos"}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <FormProvider {...form}>
                <div className="opacity-100">
                    {/* pointer-events-none removed to allow interactivity with accordion */}
                    <BudgetPreview />
                </div>
            </FormProvider>
        </div>
    );
}
