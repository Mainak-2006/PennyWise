import { useRouter } from 'expo-router';

import { BudgetForm } from '@components/ui/BudgetForm';
import { useBudgets } from '@components/ui/BudgetsProvider';
import { BUDGET_CATEGORIES } from '@services/budgets';

export default function AddBudget() {
  const router = useRouter();
  const { budgets, addBudget } = useBudgets();
  const used = new Set(budgets.map((budget) => budget.category));
  const availableCategories = BUDGET_CATEGORIES.filter((category) => !used.has(category));

  return (
    <BudgetForm
      title="Add Budget"
      description="Choose a spending category and set a monthly limit."
      submitLabel="Save Budget"
      availableCategories={availableCategories}
      onCancel={() => router.back()}
      onSubmit={async (values) => {
        await addBudget(values);
        router.replace('/budgets');
      }}
    />
  );
}
