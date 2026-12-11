import { getBudgetBySlug } from "@/data/budget";
import { getBudgetCostSettings } from "@/data/budget-cost-settings";
import { notFound } from "next/navigation";
import EditBudgetPageClient from "./EditBudgetPageClient";

export default async function EditBudgetPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const [response, settings] = await Promise.all([getBudgetBySlug(slug), getBudgetCostSettings()]);

    if ("error" in response || !response.budget) {
        notFound();
    }

    const budget = response.budget;

    return (
        <EditBudgetPageClient budget={budget} settings={settings} />
    );
}
