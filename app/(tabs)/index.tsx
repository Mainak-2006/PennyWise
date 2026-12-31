import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Flag, Plus, Receipt, Settings, Target, Wallet } from 'lucide-react-native';

import { TransactionRow } from '@components/ui/TransactionRow';
import { useAccounts } from '@components/ui/AccountsProvider';
import { useBudgets } from '@components/ui/BudgetsProvider';
import { useGoals } from '@components/ui/GoalsProvider';
import { useTransactions } from '@components/ui/TransactionsProvider';
import { useTabBarClearance } from '@components/ui/tabBarInsets';
import { formatAmount, todayISODate } from '@services/transactions';

export default function Index() {
  const router = useRouter();
  const { accounts } = useAccounts();
  const { transactions } = useTransactions();
  const { budgets } = useBudgets();
  const { goals } = useGoals();
  const currentMonth = todayISODate().slice(0, 7);
  const tabBarClearance = useTabBarClearance();

  const totalBalance = useMemo(
    () => accounts.reduce((sum, account) => sum + account.balance, 0),
    [accounts]
  );

  const { income, expense, recent } = useMemo(() => {
    const monthItems = transactions.filter((item) => item.date.startsWith(currentMonth));
    return {
      income: monthItems
        .filter((item) => item.type === 'income')
        .reduce((sum, item) => sum + item.amount, 0),
      expense: monthItems
        .filter((item) => item.type === 'expense')
        .reduce((sum, item) => sum + item.amount, 0),
      recent: [...transactions]
        .sort((a, b) => {
          if (a.date !== b.date) return a.date < b.date ? 1 : -1;
          return a.createdAt < b.createdAt ? 1 : -1;
        })
        .slice(0, 4),
    };
  }, [transactions, currentMonth]);

  return (
    <View className="flex-1 bg-[#F6FAF7] px-6 pt-14">
      <View className="flex-row items-center justify-between">
        <Text className="text-3xl font-extrabold text-[#173F35]">PennyWise</Text>
        <View className="flex-row items-center gap-2">
          <Pressable
            className="h-12 w-12 items-center justify-center rounded-full bg-[#173F35]"
            onPress={() => router.push('/transactions/add')}
            accessibilityLabel="Add transaction"
            accessibilityRole="button">
            <Plus size={24} color="#FFFFFF" />
          </Pressable>
          <Pressable
            className="h-12 w-12 items-center justify-center rounded-full border border-gray-200 bg-white"
            onPress={() => router.push('/settings')}
            accessibilityLabel="Settings"
            accessibilityRole="button">
            <Settings size={21} color="#173F35" />
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 28, paddingBottom: tabBarClearance }}>
        <View className="rounded-[28px] bg-[#173F35] p-6">
          <Text className="text-sm font-medium text-[#B7D5C4]">Total balance</Text>
          <Text className="mt-2 text-4xl font-extrabold text-white">
            {formatAmount(totalBalance)}
          </Text>
          <Text className="mt-3 text-sm text-[#B7D5C4]">
            {accounts.length === 0
              ? 'Add an account to start tracking'
              : `Across ${accounts.length} ${accounts.length === 1 ? 'account' : 'accounts'}`}
          </Text>
          {accounts.length === 0 && (
            <Pressable
              onPress={() => router.push('/accounts/add')}
              className="mt-4 h-11 w-full flex-row items-center justify-center gap-2 rounded-2xl bg-white"
              accessibilityRole="button"
              accessibilityLabel="Add an account">
              <Wallet size={18} color="#173F35" />
              <Text className="text-sm font-bold text-[#173F35]">Add Account</Text>
            </Pressable>
          )}
        </View>

        <View className="mt-4 flex-row gap-3">
          <View className="flex-1 rounded-[24px] bg-[#E5F0E8] p-4">
            <Text className="text-xs font-semibold text-[#4E7B61]">Income this month</Text>
            <Text className="mt-2 text-xl font-extrabold text-[#1B7A4B]">
              {formatAmount(income)}
            </Text>
          </View>
          <View className="flex-1 rounded-[24px] bg-[#FDECEC] p-4">
            <Text className="text-xs font-semibold text-[#A86666]">Expense this month</Text>
            <Text className="mt-2 text-xl font-extrabold text-[#C0392B]">
              {formatAmount(expense)}
            </Text>
          </View>
        </View>

        <View className="mt-4 flex-row gap-3">
          <Pressable
            onPress={() => router.push('/budgets')}
            className="flex-1 flex-row items-center gap-3 rounded-[24px] border border-gray-100 bg-white p-4"
            accessibilityRole="button"
            accessibilityLabel="Open budgets">
            <View className="h-10 w-10 items-center justify-center rounded-2xl bg-[#E5F0E8]">
              <Target size={20} color="#173F35" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-[#173F35]">Budgets</Text>
              <Text className="mt-0.5 text-xs text-gray-500">
                {budgets.length === 0 ? 'Set limits' : `${budgets.length} active`}
              </Text>
            </View>
          </Pressable>
          <Pressable
            onPress={() => router.push('/goals')}
            className="flex-1 flex-row items-center gap-3 rounded-[24px] border border-gray-100 bg-white p-4"
            accessibilityRole="button"
            accessibilityLabel="Open goals">
            <View className="h-10 w-10 items-center justify-center rounded-2xl bg-[#E5F0E8]">
              <Flag size={20} color="#173F35" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-[#173F35]">Goals</Text>
              <Text className="mt-0.5 text-xs text-gray-500">
                {goals.length === 0 ? 'Start saving' : `${goals.length} active`}
              </Text>
            </View>
          </Pressable>
        </View>

        <View className="mt-8 flex-row items-center justify-between">
          <Text className="text-xs font-bold uppercase tracking-[1.5px] text-[#71917C]">
            Recent activity
          </Text>
          <Pressable
            onPress={() => router.push('/(tabs)/activity')}
            className="flex-row items-center gap-1"
            accessibilityRole="button"
            accessibilityLabel="See all activity">
            <Text className="text-xs font-semibold text-[#173F35]">See all</Text>
            <ArrowRight size={14} color="#173F35" />
          </Pressable>
        </View>

        {recent.length === 0 ? (
          <View className="mt-4 items-center rounded-[28px] border border-gray-100 bg-white px-6 py-10">
            <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
              <Receipt size={30} color="#173F35" />
            </View>
            <Text className="mt-5 text-lg font-bold text-[#173F35]">No transactions yet</Text>
            <Text className="mt-2 text-center text-sm leading-6 text-gray-500">
              Add your first transaction to see your money in motion.
            </Text>
            <Pressable
              onPress={() => router.push('/transactions/add')}
              className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#173F35]"
              accessibilityRole="button"
              accessibilityLabel="Add your first transaction">
              <Text className="text-base font-semibold text-white">Add Transaction</Text>
            </Pressable>
          </View>
        ) : (
          <View className="mt-4">
            {recent.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                accountName={accounts.find((item) => item.id === transaction.accountId)?.name}
                toAccountName={
                  transaction.toAccountId
                    ? accounts.find((item) => item.id === transaction.toAccountId)?.name
                    : undefined
                }
                onPress={() =>
                  router.push({ pathname: '/transactions/[id]', params: { id: transaction.id } })
                }
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
