import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AlertTriangle, ArrowLeft, Pencil, Target, Trash2 } from 'lucide-react-native';

import { PinVerificationDialog } from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { ProgressMeter } from '@components/ui/ProgressMeter';
import { TransactionRow } from '@components/ui/TransactionRow';
import { useAccounts } from '@components/ui/AccountsProvider';
import { useBudgets } from '@components/ui/BudgetsProvider';
import { useTransactions } from '@components/ui/TransactionsProvider';
import { currentMonthKey, formatMonthLabel } from '@services/analytics';
import { formatAmount } from '@services/transactions';

export default function BudgetDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getBudget, deleteBudget } = useBudgets();
  const { transactions } = useTransactions();
  const { getAccount } = useAccounts();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteError, setShowDeleteError] = useState(false);

  const budget = id ? getBudget(id) : undefined;
  const month = currentMonthKey();

  const { spent, percent, remaining, overBudget, items } = useMemo(() => {
    if (!budget) {
      return { spent: 0, percent: 0, remaining: 0, overBudget: false, items: [] };
    }
    const matched = transactions.filter(
      (item) =>
        item.type === 'expense' &&
        item.date.startsWith(month) &&
        (item.category || 'Other') === budget.category
    );
    const total = matched.reduce((sum, item) => sum + item.amount, 0);
    const limit = budget.limit;
    return {
      spent: total,
      percent: limit > 0 ? (total / limit) * 100 : 0,
      remaining: limit - total,
      overBudget: total > limit,
      items: matched.sort((a, b) => (a.date < b.date ? 1 : -1)),
    };
  }, [budget, transactions, month]);

  const confirmDelete = () => {
    if (!budget || isDeleting) return;
    Alert.alert('Delete budget?', `Remove the monthly limit for "${budget.category}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void handleDelete();
        },
      },
    ]);
  };

  const handleDelete = async () => {
    if (!budget) return;
    setIsDeleting(true);
    try {
      await deleteBudget(budget.id);
      router.replace('/budgets');
    } catch {
      setShowDeleteError(true);
    } finally {
      setIsDeleting(false);
    }
  };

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

  return (
    <ScrollView className="flex-1 bg-[#F6FAF7]" contentContainerStyle={{ flexGrow: 1 }}>
      <View className="flex-1 px-6 pb-8 pt-5">
        <Pressable
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white"
          accessibilityLabel="Go back"
          accessibilityRole="button">
          <ArrowLeft size={21} color="#173F35" />
        </Pressable>

        <View className="mt-10">
          <Text className="text-3xl font-extrabold text-[#173F35]">{budget.category} Budget</Text>
          <Text className="mt-2 text-sm text-gray-500">{formatMonthLabel(month)}</Text>
        </View>

        <View className="mt-8 rounded-[28px] bg-[#173F35] p-6">
          <Text className="text-sm font-medium text-[#B7D5C4]">Spent so far</Text>
          <Text className="mt-2 text-4xl font-extrabold text-white">{formatAmount(spent)}</Text>
          <Text className="mt-2 text-sm text-[#B7D5C4]">
            of {formatAmount(budget.limit)} monthly limit
          </Text>
          <View className="mt-6">
            <ProgressMeter
              percent={percent}
              tone={overBudget ? 'warning' : 'default'}
              surface="dark"
              className="h-2.5"
            />
          </View>
          <Text className="mt-3 text-sm text-[#B7D5C4]">
            {Math.round(percent)}% used •{' '}
            {overBudget
              ? `${formatAmount(-remaining)} over budget`
              : `${formatAmount(remaining)} remaining`}
          </Text>
        </View>

        {overBudget && (
          <View className="mt-4 flex-row items-center gap-3 rounded-2xl border border-[#F3D6D6] bg-[#FDECEC] px-4 py-3">
            <AlertTriangle size={20} color="#C0392B" />
            <Text className="flex-1 text-sm font-medium text-[#C0392B]">
              You’ve exceeded this category’s monthly limit.
            </Text>
          </View>
        )}

        <View className="mt-8">
          <Text className="mb-4 text-xs font-bold uppercase tracking-[1.5px] text-[#71917C]">
            {formatMonthLabel(month)} {budget.category} transactions
          </Text>
          {items.length === 0 ? (
            <View className="items-center rounded-[28px] border border-gray-100 bg-white px-6 py-8">
              <Text className="text-base font-bold text-[#173F35]">No spending yet</Text>
              <Text className="mt-2 text-center text-sm text-gray-500">
                Expenses in {budget.category} will appear here automatically.
              </Text>
            </View>
          ) : (
            items.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                accountName={getAccount(transaction.accountId)?.name}
                onPress={() =>
                  router.push({
                    pathname: '/transactions/[id]',
                    params: { id: transaction.id },
                  })
                }
              />
            ))
          )}
        </View>

        <Pressable
          onPress={() => router.push({ pathname: '/budgets/edit/[id]', params: { id: budget.id } })}
          className="mt-8 h-14 w-full flex-row items-center justify-center gap-2 rounded-2xl bg-[#173F35]"
          accessibilityRole="button"
          accessibilityLabel="Edit budget">
          <Pencil size={18} color="#FFFFFF" />
          <Text className="text-base font-bold text-white">Edit Budget</Text>
        </Pressable>

        <Pressable
          onPress={confirmDelete}
          disabled={isDeleting}
          className={`mt-3 h-14 w-full flex-row items-center justify-center gap-2 rounded-2xl border border-[#F3D6D6] bg-[#FDECEC] ${
            isDeleting ? 'opacity-60' : ''
          }`}
          accessibilityRole="button"
          accessibilityLabel="Delete budget">
          <Trash2 size={19} color="#C0392B" />
          <Text className="text-base font-bold text-[#C0392B]">
            {isDeleting ? 'Deleting...' : 'Delete Budget'}
          </Text>
        </Pressable>
      </View>

      <PinVerificationDialog
        visible={showDeleteError}
        status="error"
        title="Couldn't delete budget"
        message="Something went wrong while deleting this budget. Please try again."
        onAction={() => setShowDeleteError(false)}
        onDismiss={() => setShowDeleteError(false)}
      />
    </ScrollView>
  );
}
