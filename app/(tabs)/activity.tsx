import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus, Receipt, Search, X } from 'lucide-react-native';

import { TransactionRow } from '@components/ui/TransactionRow';
import { useAccounts } from '@components/ui/AccountsProvider';
import { DatePicker } from '@components/ui/DatePicker';
import { useTransactions } from '@components/ui/TransactionsProvider';
import { useTabBarClearance } from '@components/ui/tabBarInsets';
import { formatMonthLabel } from '@services/analytics';
import {
  buildActivityFilterParams,
  filterActivityTransactions,
  getActivityTotals,
  parseActivityFilterParams,
  type ActivityFilterInput,
} from '@services/activityFilters';
import {
  CATEGORIES,
  formatAmount,
  formatDate,
  groupTransactionsByDate,
  todayISODate,
} from '@services/transactions';

type ActivityParams = {
  category?: string;
  month?: string;
  type?: string;
  accountId?: string;
  query?: string;
};

type ChipOption = { value: string; label: string };

function FilterChips({
  options,
  value,
  onChange,
  accessibilityPrefix,
}: {
  options: readonly ChipOption[];
  value: string;
  onChange: (value: string) => void;
  accessibilityPrefix: string;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value || 'all'}
            onPress={() => onChange(option.value)}
            className={`mr-2 rounded-2xl border px-4 py-2.5 ${
              selected ? 'border-[#173F35] bg-[#173F35]' : 'border-gray-200 bg-white'
            }`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${accessibilityPrefix}: ${option.label}`}>
            <Text className={`text-sm font-semibold ${selected ? 'text-white' : 'text-[#173F35]'}`}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export default function Activity() {
  const router = useRouter();
  const params = useLocalSearchParams<ActivityParams>();
  const { transactions, loading } = useTransactions();
  const { accounts, getAccount } = useAccounts();
  const currentMonth = todayISODate().slice(0, 7);
  const tabBarClearance = useTabBarClearance();

  const filters = useMemo(
    () =>
      parseActivityFilterParams({
        category: params.category,
        month: params.month,
        type: params.type,
        accountId: params.accountId,
        query: params.query,
      }),
    [params.category, params.month, params.type, params.accountId, params.query]
  );
  const [searchText, setSearchText] = useState(filters.query);
  const [lastQueryParam, setLastQueryParam] = useState(filters.query);
  // Sync local text when a deep link supplies a new query param.
  if (filters.query !== lastQueryParam) {
    setLastQueryParam(filters.query);
    setSearchText(filters.query);
  }

  const updateParams = useCallback(
    (patch: Partial<ActivityFilterInput>) => {
      const next = buildActivityFilterParams({ ...filters, ...patch });
      router.replace({ pathname: '/(tabs)/activity', params: next });
    },
    [filters, router]
  );

  const clearAllFilters = useCallback(() => {
    setSearchText('');
    router.replace('/(tabs)/activity');
  }, [router]);

  const categoryOptions = useMemo<ChipOption[]>(() => {
    const names = new Set<string>([
      ...CATEGORIES.expense,
      ...CATEGORIES.income,
      ...transactions.map((item) => item.category || 'Other'),
    ]);
    return [
      { value: '', label: 'All categories' },
      ...[...names]
        .sort((a, b) => a.localeCompare(b))
        .map((name) => ({ value: name, label: name })),
    ];
  }, [transactions]);

  const accountOptions = useMemo<ChipOption[]>(
    () => [
      { value: '', label: 'All accounts' },
      ...accounts.map((account) => ({ value: account.id, label: account.name })),
    ],
    [accounts]
  );

  const typeOptions = useMemo<ChipOption[]>(
    () => [
      { value: '', label: 'All types' },
      { value: 'expense', label: 'Expense' },
      { value: 'income', label: 'Income' },
      { value: 'transfer', label: 'Transfer' },
    ],
    []
  );

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onClear: () => void }[] = [];
    const trimmedQuery = searchText.trim();
    if (trimmedQuery) {
      chips.push({
        key: 'query',
        label: `Search: ${trimmedQuery}`,
        onClear: () => setSearchText(''),
      });
    }
    if (filters.month) {
      chips.push({
        key: 'month',
        label: formatMonthLabel(filters.month),
        onClear: () => updateParams({ month: '' }),
      });
    }
    if (filters.type) {
      chips.push({
        key: 'type',
        label: filters.type.charAt(0).toUpperCase() + filters.type.slice(1),
        onClear: () => updateParams({ type: '' }),
      });
    }
    if (filters.accountId) {
      const accountName = getAccount(filters.accountId)?.name ?? 'Account';
      chips.push({
        key: 'accountId',
        label: accountName,
        onClear: () => updateParams({ accountId: '' }),
      });
    }
    if (filters.category) {
      chips.push({
        key: 'category',
        label: filters.category,
        onClear: () => updateParams({ category: '' }),
      });
    }
    return chips;
  }, [filters, getAccount, searchText, updateParams]);

  const hasFilters = activeChips.length > 0;
  const effectiveFilters = useMemo<ActivityFilterInput>(
    () => ({ ...filters, query: searchText.trim() }),
    [filters, searchText]
  );

  const { groups, income, expense, filteredCount } = useMemo(() => {
    const visible = filterActivityTransactions(transactions, effectiveFilters, accounts);
    const totals = getActivityTotals(visible);
    return {
      groups: groupTransactionsByDate(visible),
      income: totals.income,
      expense: totals.expense,
      filteredCount: visible.length,
    };
  }, [transactions, effectiveFilters, accounts]);

  const scopeLabel = filters.month ? formatMonthLabel(filters.month, true) : 'All time';

  return (
    <View className="flex-1 bg-[#F6FAF7] px-6 pt-14">
      <View className="flex-row items-center justify-between">
        <Text className="text-3xl font-extrabold text-[#173F35]">Activity</Text>
        <Pressable
          className="h-12 w-12 items-center justify-center rounded-full bg-[#173F35]"
          onPress={() => router.push('/transactions/add')}
          accessibilityLabel="Add transaction"
          accessibilityRole="button">
          <Plus size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 24, paddingBottom: tabBarClearance }}>
        <View className="mb-4 h-12 flex-row items-center rounded-2xl border border-gray-200 bg-white px-4">
          <Search size={18} color="#71917C" />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search notes, categories, accounts"
            placeholderTextColor="#9AA8A0"
            returnKeyType="search"
            className="ml-3 flex-1 text-sm font-medium text-[#173F35]"
            accessibilityLabel="Search transactions"
          />
          {searchText ? (
            <Pressable
              onPress={() => setSearchText('')}
              hitSlop={8}
              className="h-7 w-7 items-center justify-center rounded-full bg-gray-100"
              accessibilityRole="button"
              accessibilityLabel="Clear search">
              <X size={15} color="#6B7280" />
            </Pressable>
          ) : null}
        </View>

        <FilterChips
          options={typeOptions}
          value={filters.type}
          onChange={(type) => updateParams({ type: parseActivityFilterParams({ type }).type })}
          accessibilityPrefix="Type"
        />
        <FilterChips
          options={accountOptions}
          value={filters.accountId}
          onChange={(accountId) => updateParams({ accountId })}
          accessibilityPrefix="Account"
        />
        <FilterChips
          options={categoryOptions}
          value={filters.category}
          onChange={(category) => updateParams({ category })}
          accessibilityPrefix="Category"
        />

        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-xs font-bold uppercase tracking-[1.5px] text-[#71917C]">
            Overview
          </Text>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => updateParams({ month: '' })}
              className={`rounded-2xl border px-3.5 py-2 ${
                filters.month ? 'border-gray-200 bg-white' : 'border-[#173F35] bg-[#173F35]'
              }`}
              accessibilityRole="button"
              accessibilityState={{ selected: !filters.month }}
              accessibilityLabel="Show all time">
              <Text
                className={`text-xs font-semibold ${
                  filters.month ? 'text-[#173F35]' : 'text-white'
                }`}>
                All time
              </Text>
            </Pressable>
            <DatePicker
              mode="month"
              variant="pill"
              label="Activity month"
              value={filters.month || currentMonth}
              onChange={(month) => updateParams({ month })}
              maximumDate={currentMonth}
            />
          </View>
        </View>

        {hasFilters && (
          <View className="mb-5 rounded-2xl border border-[#D6E6DB] bg-[#E5F0E8] px-4 py-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-semibold text-[#4E7B61]">
                {filteredCount} {filteredCount === 1 ? 'result' : 'results'}
              </Text>
              <Pressable
                onPress={clearAllFilters}
                hitSlop={8}
                className="flex-row items-center gap-1 rounded-full bg-white px-2.5 py-1"
                accessibilityRole="button"
                accessibilityLabel="Clear filters">
                <X size={13} color="#173F35" />
                <Text className="text-xs font-bold text-[#173F35]">Clear all</Text>
              </Pressable>
            </View>
            <View className="mt-2 flex-row flex-wrap gap-2">
              {activeChips.map((chip) => (
                <Pressable
                  key={chip.key}
                  onPress={chip.onClear}
                  className="flex-row items-center gap-1 rounded-full border border-[#C7DDCE] bg-white px-3 py-1.5"
                  accessibilityRole="button"
                  accessibilityLabel={`Remove filter: ${chip.label}`}>
                  <Text
                    className="max-w-[190px] text-xs font-semibold text-[#173F35]"
                    numberOfLines={1}>
                    {chip.label}
                  </Text>
                  <X size={12} color="#4E7B61" />
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <View className="flex-row gap-3">
          <View className="flex-1 rounded-[24px] bg-[#E5F0E8] p-4">
            <Text className="text-xs font-semibold text-[#4E7B61]">{scopeLabel} in</Text>
            <Text className="mt-2 text-xl font-extrabold text-[#1B7A4B]">
              {formatAmount(income)}
            </Text>
          </View>
          <View className="flex-1 rounded-[24px] bg-[#FDECEC] p-4">
            <Text className="text-xs font-semibold text-[#A86666]">{scopeLabel} out</Text>
            <Text className="mt-2 text-xl font-extrabold text-[#C0392B]">
              {formatAmount(expense)}
            </Text>
          </View>
        </View>

        {!loading && filteredCount === 0 ? (
          <View className="mt-8 items-center rounded-[28px] border border-gray-100 bg-white px-6 py-10">
            <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
              <Receipt size={30} color="#173F35" />
            </View>
            <Text className="mt-5 text-lg font-bold text-[#173F35]">
              {hasFilters ? 'No matching transactions' : 'No transactions yet'}
            </Text>
            <Text className="mt-2 text-center text-sm leading-6 text-gray-500">
              {hasFilters
                ? 'Try clearing a filter or record a new transaction.'
                : 'Record your first expense, income, or transfer to see it here.'}
            </Text>
            <Pressable
              onPress={hasFilters ? clearAllFilters : () => router.push('/transactions/add')}
              className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#173F35]"
              accessibilityRole="button"
              accessibilityLabel={hasFilters ? 'Clear filters' : 'Add your first transaction'}>
              <Text className="text-base font-semibold text-white">
                {hasFilters ? 'Clear Filters' : 'Add Transaction'}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="mt-8">
            {groups.map((group) => (
              <View key={group.date} className="mb-5">
                <Text className="mb-3 text-xs font-bold uppercase tracking-[1.2px] text-[#71917C]">
                  {formatDate(group.date)}
                </Text>
                {group.items.map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    accountName={getAccount(transaction.accountId)?.name}
                    toAccountName={
                      transaction.toAccountId
                        ? getAccount(transaction.toAccountId)?.name
                        : undefined
                    }
                    onPress={() =>
                      router.push({
                        pathname: '/transactions/[id]',
                        params: { id: transaction.id },
                      })
                    }
                  />
                ))}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
