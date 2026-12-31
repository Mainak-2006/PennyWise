import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Target } from 'lucide-react-native';

import { BudgetForm } from '@components/ui/BudgetForm';
import { useBudgets } from '@components/ui/BudgetsProvider';
import { BUDGET_CATEGORIES } from '@services/budgets';

export default function EditBudget() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loading, getBudget, updateBudget, budgets } = useBudgets();
  const budget = id ? getBudget(id) : undefined;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F6FAF7]">
        <ActivityIndicator size="large" color="#173F35" />
      </View>
    );
  }

  if (!budget) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F6FAF7] px-6">
        <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
          <Target size={30} color="#173F35" />
        </View>
        <Text className="mt-5 text-xl font-bold text-[#173F35]">Budget not found</Text>
        <Text className="mt-2 text-center text-sm text-gray-500">
          This budget may have been removed.
        </Text>
        <Pressable
          onPress={() => router.replace('/budgets')}
          className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#173F35]"
          accessibilityRole="button"
          accessibilityLabel="Back to budgets">
          <Text className="text-base font-semibold text-white">Back to Budgets</Text>
        </Pressable>
      </View>
    );
  }

  const used = new Set(budgets.map((item) => item.category));
  const availableCategories = [
    budget.category,
    ...BUDGET_CATEGORIES.filter((category) => !used.has(category)),
  ];

  return (
    <BudgetForm
      key={budget.id}
      title="Edit Budget"
      description={`Update the monthly limit for ${budget.category}.`}
      submitLabel="Save Changes"
      initial={budget}
      availableCategories={availableCategories}
      onCancel={() => router.back()}
      onSubmit={async (values) => {
        await updateBudget(budget.id, values);
        router.replace({ pathname: '/budgets/[id]', params: { id: budget.id } });
      }}
    />
  );
}
