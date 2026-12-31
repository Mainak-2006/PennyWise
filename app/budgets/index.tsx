import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, ChevronRight, Plus, Target } from 'lucide-react-native';

import { ProgressMeter } from '@components/ui/ProgressMeter';
import { useBudgets } from '@components/ui/BudgetsProvider';
import { useTransactions } from '@components/ui/TransactionsProvider';
import { currentMonthKey, formatMonthLabel } from '@services/analytics';
import { formatAmount } from '@services/transactions';
import { getBudgetProgress } from '@services/budgets';

export default function Budgets() {
  const router = useRouter();
  const { budgets, loading } = useBudgets();
  const { transactions } = useTransactions();
  const month = currentMonthKey();
  const progress = useMemo(
    () => getBudgetProgress(budgets, transactions, month),
    [budgets, transactions, month]
  );

  const totalLimit = progress.reduce((sum, item) => sum + item.budget.limit, 0);
  const totalSpent = progress.reduce((sum, item) => sum + item.spent, 0);
  const overallPercent = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;

  return (
    <View className="flex-1 bg-[#F6FAF7] px-6 pb-10 pt-14">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => router.back()}
            className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white"
            accessibilityLabel="Go back"
            accessibilityRole="button">
            <ArrowLeft size={21} color="#173F35" />
          </Pressable>
          <Text className="text-3xl font-extrabold text-[#173F35]">Budgets</Text>
        </View>
        <Pressable
          className="h-12 w-12 items-center justify-center rounded-full bg-[#173F35]"
          onPress={() => router.push('/budgets/add')}
          accessibilityLabel="Add budget"
          accessibilityRole="button">
          <Plus size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 28 }}>
        <View className="rounded-[28px] bg-[#173F35] p-6">
          <Text className="text-sm font-medium text-[#B7D5C4]">
            {formatMonthLabel(month)} budget
          </Text>
          <Text className="mt-2 text-3xl font-extrabold text-white">
            {formatAmount(totalSpent)}{' '}
            <Text className="text-lg font-medium text-[#B7D5C4]">/ {formatAmount(totalLimit)}</Text>
          </Text>
          <View className="mt-5">
            <ProgressMeter
              percent={overallPercent}
              tone={totalSpent > totalLimit ? 'warning' : 'default'}
              surface="dark"
              className="h-2.5"
            />
          </View>
          <Text className="mt-3 text-sm text-[#B7D5C4]">
            {totalLimit === 0
              ? 'Set category limits to track monthly spending'
              : totalSpent > totalLimit
                ? `${formatAmount(totalSpent - totalLimit)} over budget`
                : `${formatAmount(totalLimit - totalSpent)} left this month`}
          </Text>
        </View>

        {!loading && progress.length === 0 ? (
          <View className="mt-8 items-center rounded-[28px] border border-gray-100 bg-white px-6 py-10">
            <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
              <Target size={30} color="#173F35" />
            </View>
            <Text className="mt-5 text-lg font-bold text-[#173F35]">No budgets yet</Text>
            <Text className="mt-2 text-center text-sm leading-6 text-gray-500">
              Set a monthly limit for categories like Food or Shopping and track spending as it
              happens.
            </Text>
            <Pressable
              onPress={() => router.push('/budgets/add')}
              className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#173F35]"
              accessibilityRole="button"
              accessibilityLabel="Create your first budget">
              <Text className="text-base font-semibold text-white">Create Budget</Text>
            </Pressable>
          </View>
        ) : (
          <View className="mt-8">
            <Text className="mb-4 text-xs font-bold uppercase tracking-[1.5px] text-[#71917C]">
              Category limits
            </Text>
            {progress.map((item) => (
              <Pressable
                key={item.budget.id}
                onPress={() =>
                  router.push({ pathname: '/budgets/[id]', params: { id: item.budget.id } })
                }
                className="mb-3 rounded-3xl border border-gray-100 bg-white p-4"
                accessibilityRole="button"
                accessibilityLabel={`Open ${item.budget.category} budget`}>
                <View className="flex-row items-center justify-between">
                  <Text className="text-base font-semibold text-[#173F35]">
                    {item.budget.category}
                  </Text>
                  <ChevronRight size={18} color="#AAB9AD" />
                </View>
                <View className="mt-3 flex-row items-baseline justify-between">
                  <Text className="text-sm font-bold text-[#173F35]">
                    {formatAmount(item.spent)}
                    <Text className="font-normal text-gray-400">
                      {' '}
                      / {formatAmount(item.budget.limit)}
                    </Text>
                  </Text>
                  <Text
                    className={`text-xs font-semibold ${
                      item.overBudget ? 'text-[#C0392B]' : 'text-[#71917C]'
                    }`}>
                    {item.overBudget
                      ? `${formatAmount(-item.remaining)} over`
                      : `${formatAmount(item.remaining)} left`}
                  </Text>
                </View>
                <View className="mt-3">
                  <ProgressMeter
                    percent={item.percent}
                    tone={item.overBudget ? 'warning' : 'default'}
                  />
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
