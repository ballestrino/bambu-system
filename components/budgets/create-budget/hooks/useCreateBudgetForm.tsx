import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Resolver } from 'react-hook-form';
import { withTicketsLine } from '@/components/budgets/create-budget/transport/transport-lines';
import { calculateEstimates } from '@/lib/budget-calculations';
import {
    BudgetSchema,
    defaultBudgetValues,
    type BudgetCostSettingsValues,
    type BudgetFormValues,
} from '@/schemas/BudgetSchema';
import { useRouter } from 'next/navigation';
import { useCreateBudgetMutation } from '../../hooks/useCreateBudgetMutation';

// Un presupuesto nuevo arranca con la hora nominal, la licencia y los gastos
// generales de Configuración → Presupuestos, y con los boletos ya calculados.
const startingValues = (settings: BudgetCostSettingsValues): BudgetFormValues => {
    const values = {
        ...defaultBudgetValues,
        nominal_hour: settings.nominalHour,
        leave_contribution: settings.leavePercent,
        overhead_per_hour: settings.overheadPerHour,
    };
    const { transportation_cost } = calculateEstimates(values);
    return { ...values, transportation_cost, transport_items: withTicketsLine([], transportation_cost) };
};

export default function useCreateBudgetForm(settings: BudgetCostSettingsValues) {
    const router = useRouter();

    const form = useForm<BudgetFormValues>({
        resolver: zodResolver(BudgetSchema) as unknown as Resolver<BudgetFormValues>,
        defaultValues: startingValues(settings),
        mode: "onChange", // Enable real-time validation/observation
    });

    const { createBudgetAsync, isCreating } = useCreateBudgetMutation();

    const onSubmit = async (data: BudgetFormValues) => {
        try {
            await createBudgetAsync(data);
            router.push("/dashboard/budgets");
        } catch (error) {
            // Error handling is already done in the hook via toast
            console.error(error);
        }
    };

    return {
        form,
        isPending: isCreating,
        onSubmit,
    }
}
