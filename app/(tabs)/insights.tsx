import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BarChart3, ChevronRight, PieChart, TrendingDown, TrendingUp } from 'lucide-react-native';

import { useTransactions } from '@components/ui/TransactionsProvider';
import { useTabBarClearance } from '@components/ui/tabBarInsets';
import {
  currentMonthKey,
  formatMonthLabel,
  getCategoryTotals,
  getMonthSummary,
  getMonthlyTrend,
  shiftMonth,
} from '@services/analytics';
import { formatAmount } from '@services/transactions';

function ChangeBadge({
  current,
  previous,
  higherIsBetter,
}: {
  current: number;
  previous: number;
  higherIsBetter: boolean;
}) {
  if (previous === 0) {
    return <Text className="text-[11px] font-medium text-gray-400">vs last month: —</Text>;
  }

  const change = ((current - previous) / previous) * 100;
  const up = change >= 0;
  const good = up === higherIsBetter;
  return (
    <View className="flex-row items-center gap-1">
      {up ? (
        <TrendingUp size={13} color={good ? '#1B7A4B' : '#C0392B'} />
      ) : (
        <TrendingDown size={13} color={good ? '#1B7A4B' : '#C0392B'} />
      )}
      <Text className={`text-[11px] font-semibold ${good ? 'text-[#1B7A4B]' : 'text-[#C0392B]'}`}>
        {Math.abs(change).toFixed(0)}% {up ? 'up' : 'down'}
      </Text>
      <Text className="text-[11px] text-gray-400">vs last month</Text>
    </View>
  );
}

export default function Insights() {
  const router = useRouter();
  const { transactions, loading } = useTransactions();
  const month = currentMonthKey();
  const previousMonth = shiftMonth(month, -1);
  const tabBarClearance = useTabBarClearance();

  const { summary, previous, trend, categories } = useMemo(
    () => ({
      summary: getMonthSummary(transactions, month),
      previous: getMonthSummary(transactions, previousMonth),
      trend: getMonthlyTrend(transactions, month, 6),
      categories: getCategoryTotals(transactions, month, 'expense'),
    }),
    [transactions, month, previousMonth]
  );

  const maxTrend = Math.max(1, ...trend.flatMap((point) => [point.income, point.expense]));

  return (
    <View className="flex-1 bg-[#F6FAF7] px-6 pt-14">
      <View className="flex-row items-center justify-between">
        <Text className="text-3xl font-extrabold text-[#173F35]">Insights</Text>
        <Pressable
          onPress={() => router.push('/reports')}
          className="h-12 w-12 items-center justify-center rounded-full border border-gray-200 bg-white"
          accessibilityLabel="Open reports"
          accessibilityRole="button">
          <BarChart3 size={21} color="#173F35" />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 28, paddingBottom: tabBarClearance }}>
        <View className="rounded-[28px] bg-[#173F35] p-6">
          <Text className="text-sm font-medium text-[#B7D5C4]">
            {formatMonthLabel(month)} overview
          </Text>
          <Text className="mt-2 text-3xl font-extrabold text-white">
            {formatAmount(summary.net)}
          </Text>
          <Text className="mt-1 text-sm text-[#B7D5C4]">Net saved this month</Text>

          <View className="mt-6 flex-row gap-4 border-t border-white/15 pt-5">
            <View className="flex-1">
              <Text className="text-xs font-medium text-[#B7D5C4]">Income</Text>
              <Text className="mt-1 text-lg font-bold text-[#A7F3D0]">
                {formatAmount(summary.income)}
              </Text>
              <View className="mt-1">
                <ChangeBadge current={summary.income} previous={previous.income} higherIsBetter />
              </View>
            </View>
            <View className="flex-1">
              <Text className="text-xs font-medium text-[#B7D5C4]">Expense</Text>
              <Text className="mt-1 text-lg font-bold text-[#F9C4C4]">
                {formatAmount(summary.expense)}
              </Text>
              <View className="mt-1">
                <ChangeBadge
                  current={summary.expense}
                  previous={previous.expense}
                  higherIsBetter={false}
                />
              </View>
            </View>
          </View>
        </View>

        {/* 6-month trend */}
        <View className="mt-8">
          <Text className="text-xs font-bold uppercase tracking-[1.5px] text-[#71917C]">
            Last 6 months
          </Text>
          <View className="mt-4 rounded-[28px] border border-gray-100 bg-white p-5">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-[#173F35]">Income vs expense</Text>
              <View className="flex-row items-center gap-3">
                <View className="flex-row items-center gap-1">
                  <View className="h-2.5 w-2.5 rounded-full bg-[#34A853]" />
                  <Text className="text-[11px] font-medium text-gray-500">In</Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <View className="h-2.5 w-2.5 rounded-full bg-[#E57373]" />
                  <Text className="text-[11px] font-medium text-gray-500">Out</Text>
                </View>
              </View>
            </View>

            <View className="mt-5 flex-row items-end justify-between gap-2" style={{ height: 130 }}>
              {trend.map((point) => (
                <View key={point.month} className="flex-1 items-center">
                  <View className="flex-row items-end justify-center gap-1" style={{ height: 106 }}>
                    <View
                      style={{
                        height: Math.max(point.income > 0 ? 4 : 0, (point.income / maxTrend) * 100),
                      }}
                      className="w-3 rounded-t-full bg-[#34A853]"
                      accessibilityLabel={`${point.label} income ${formatAmount(point.income)}`}
                    />
                    <View
                      style={{
                        height: Math.max(
                          point.expense > 0 ? 4 : 0,
                          (point.expense / maxTrend) * 100
                        ),
                      }}
                      className="w-3 rounded-t-full bg-[#E57373]"
                      accessibilityLabel={`${point.label} expense ${formatAmount(point.expense)}`}
                    />
                  </View>
                  <Text className="mt-2 text-[11px] font-semibold text-gray-500">
                    {point.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Category breakdown */}
        <View className="mt-8">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-bold uppercase tracking-[1.5px] text-[#71917C]">
              Spending by category
            </Text>
            <Text className="text-xs font-medium text-gray-400">
              {formatMonthLabel(month, true)}
            </Text>
          </View>

          {!loading && categories.length === 0 ? (
            <View className="mt-4 items-center rounded-[28px] border border-gray-100 bg-white px-6 py-10">
              <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
                <PieChart size={30} color="#173F35" />
              </View>
              <Text className="mt-5 text-lg font-bold text-[#173F35]">No spending yet</Text>
              <Text className="mt-2 text-center text-sm leading-6 text-gray-500">
                Add an expense to see your category breakdown here.
              </Text>
            </View>
          ) : (
            <View className="mt-4 rounded-[28px] border border-gray-100 bg-white p-5">
              {categories.map((item) => (
                <Pressable
                  key={item.category}
                  onPress={() =>
                    router.push({
                      pathname: '/(tabs)/activity',
                      params: { category: item.category, month },
                    })
                  }
                  className="mb-4 last:mb-0"
                  accessibilityRole="button"
                  accessibilityLabel={`View ${item.category} transactions`}>
                  <View className="flex-row items-center justify-between">
                    <Text className="text-sm font-semibold text-[#173F35]">
                      {item.category}{' '}
                      <Text className="font-normal text-gray-400">({item.count})</Text>
                    </Text>
                    <View className="flex-row items-center gap-2">
                      <Text className="text-sm font-bold text-[#173F35]">
                        {formatAmount(item.amount)}
                      </Text>
                      <ChevronRight size={15} color="#AAB9AD" />
                    </View>
                  </View>
                  <View className="mt-2 h-2 overflow-hidden rounded-full bg-[#EEF3EF]">
                    <View
                      style={{ width: `${Math.max(3, item.percent)}%` }}
                      className="h-full rounded-full bg-[#173F35]"
                    />
                  </View>
                  <Text className="mt-1 text-right text-[11px] text-gray-400">
                    {Math.round(item.percent)}% of spending
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
