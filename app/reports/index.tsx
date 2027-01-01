import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  PieChart,
} from 'lucide-react-native';

import { PinVerificationDialog } from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { useAccounts } from '@components/ui/AccountsProvider';
import { DatePicker } from '@components/ui/DatePicker';
import { useTransactions } from '@components/ui/TransactionsProvider';
import {
  currentMonthKey,
  exportTransactionsCsvFile,
  filterTransactionsByMonth,
  formatMonthLabel,
  getCategoryTotals,
  getMonthSummary,
  getMonthlyTrend,
  shiftMonth,
} from '@services/analytics';
import { formatAmount } from '@services/transactions';

export default function Reports() {
  const router = useRouter();
  const { transactions } = useTransactions();
  const { accounts } = useAccounts();
  const currentMonth = currentMonthKey();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [categoryType, setCategoryType] = useState<'expense' | 'income'>('expense');
  const [showExportError, setShowExportError] = useState(false);

  const monthItems = useMemo(
    () => filterTransactionsByMonth(transactions, selectedMonth),
    [transactions, selectedMonth]
  );
  const summary = useMemo(
    () => getMonthSummary(transactions, selectedMonth),
    [transactions, selectedMonth]
  );
  const categories = useMemo(
    () => getCategoryTotals(transactions, selectedMonth, categoryType),
    [transactions, selectedMonth, categoryType]
  );
  const trend = useMemo(
    () => getMonthlyTrend(transactions, selectedMonth, 6),
    [transactions, selectedMonth]
  );
  const maxTrend = Math.max(1, ...trend.flatMap((point) => [point.income, point.expense]));

  const handleShare = async () => {
    if (monthItems.length === 0) return;
    try {
      await exportTransactionsCsvFile(monthItems, accounts, selectedMonth);
    } catch {
      setShowExportError(true);
    }
  };

  return (
    <View className="flex-1 bg-[#F6FAF7] px-6 pb-10 pt-5">
      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white"
          accessibilityLabel="Go back"
          accessibilityRole="button">
          <ArrowLeft size={21} color="#173F35" />
        </Pressable>
        <Text className="text-2xl font-extrabold text-[#173F35]">Reports</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 24 }}>
        <View className="flex-row items-center justify-between rounded-[24px] border border-gray-100 bg-white px-4 py-3">
          <Pressable
            onPress={() => setSelectedMonth((month) => shiftMonth(month, -1))}
            hitSlop={8}
            className="h-10 w-10 items-center justify-center rounded-2xl bg-[#F6FAF7]"
            accessibilityRole="button"
            accessibilityLabel="Previous month">
            <ChevronLeft size={20} color="#173F35" />
          </Pressable>
          <DatePicker
            mode="month"
            variant="pill"
            label="Report month"
            value={selectedMonth}
            onChange={setSelectedMonth}
            maximumDate={currentMonth}
          />
          <Pressable
            onPress={() => setSelectedMonth((month) => shiftMonth(month, 1))}
            disabled={selectedMonth >= currentMonth}
            hitSlop={8}
            className={`h-10 w-10 items-center justify-center rounded-2xl bg-[#F6FAF7] ${
              selectedMonth >= currentMonth ? 'opacity-35' : ''
            }`}
            accessibilityRole="button"
            accessibilityLabel="Next month"
            accessibilityState={{ disabled: selectedMonth >= currentMonth }}>
            <ChevronRight size={20} color="#173F35" />
          </Pressable>
        </View>

        <View className="mt-5 rounded-[28px] bg-[#173F35] p-6">
          <Text className="text-sm font-medium text-[#B7D5C4]">Net saved</Text>
          <Text className="mt-2 text-4xl font-extrabold text-white">
            {formatAmount(summary.net)}
          </Text>
          <Text className="mt-2 text-sm text-[#B7D5C4]">
            {summary.count} {summary.count === 1 ? 'transaction' : 'transactions'} in{' '}
            {formatMonthLabel(selectedMonth)}
          </Text>

          <View className="mt-6 flex-row gap-4 border-t border-white/15 pt-5">
            <View className="flex-1">
              <Text className="text-xs font-medium text-[#B7D5C4]">Income</Text>
              <Text className="mt-1 text-lg font-bold text-[#A7F3D0]">
                {formatAmount(summary.income)}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-xs font-medium text-[#B7D5C4]">Expense</Text>
              <Text className="mt-1 text-lg font-bold text-[#F9C4C4]">
                {formatAmount(summary.expense)}
              </Text>
            </View>
          </View>
        </View>

        {/* Trend */}
        <View className="mt-8">
          <Text className="text-xs font-bold uppercase tracking-[1.5px] text-[#71917C]">
            6-month trend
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
                    />
                    <View
                      style={{
                        height: Math.max(
                          point.expense > 0 ? 4 : 0,
                          (point.expense / maxTrend) * 100
                        ),
                      }}
                      className="w-3 rounded-t-full bg-[#E57373]"
                    />
                  </View>
                  <Text
                    className={`mt-2 text-[11px] font-semibold ${
                      point.month === selectedMonth ? 'text-[#173F35]' : 'text-gray-500'
                    }`}>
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
              Category breakdown
            </Text>
            <View className="flex-row rounded-2xl border border-gray-200 bg-white p-1">
              {(['expense', 'income'] as const).map((option) => (
                <Pressable
                  key={option}
                  onPress={() => setCategoryType(option)}
                  className={`rounded-xl px-3 py-1.5 ${
                    categoryType === option ? 'bg-[#173F35]' : 'bg-transparent'
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: categoryType === option }}>
                  <Text
                    className={`text-xs font-semibold capitalize ${
                      categoryType === option ? 'text-white' : 'text-[#173F35]'
                    }`}>
                    {option}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {categories.length === 0 ? (
            <View className="mt-4 items-center rounded-[28px] border border-gray-100 bg-white px-6 py-10">
              <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
                <PieChart size={30} color="#173F35" />
              </View>
              <Text className="mt-5 text-base font-bold text-[#173F35]">
                No {categoryType} categories this month
              </Text>
              <Text className="mt-2 text-center text-sm text-gray-500">
                Switch months or add a transaction to see a breakdown.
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
                      params: { category: item.category, month: selectedMonth },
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
                    {Math.round(item.percent)}% of {categoryType}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <Pressable
          onPress={() => void handleShare()}
          disabled={monthItems.length === 0}
          className={`mt-8 h-14 w-full flex-row items-center justify-center gap-2 rounded-2xl bg-[#173F35] ${
            monthItems.length === 0 ? 'opacity-40' : ''
          }`}
          accessibilityRole="button"
          accessibilityLabel="Share CSV report">
          <FileSpreadsheet size={19} color="#FFFFFF" />
          <Text className="text-base font-bold text-white">Share CSV Report</Text>
        </Pressable>
      </ScrollView>

      <PinVerificationDialog
        visible={showExportError}
        status="error"
        title="Couldn't share report"
        message="Something went wrong while preparing the CSV report. Please try again."
        onAction={() => setShowExportError(false)}
        onDismiss={() => setShowExportError(false)}
      />
    </View>
  );
}
