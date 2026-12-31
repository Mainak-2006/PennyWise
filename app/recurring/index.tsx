import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Pause, Pencil, Play, Plus, Repeat, Trash2, X } from 'lucide-react-native';

import { useAccounts } from '@components/ui/AccountsProvider';
import { useRecurring } from '@components/ui/RecurringProvider';
import { RECURRING_FREQUENCY_LABELS, type RecurringRule } from '@services/recurring';
import { formatAmount } from '@services/transactions';

function frequencyLabel(rule: RecurringRule): string {
  return `Every ${RECURRING_FREQUENCY_LABELS[rule.frequency]}`;
}

function typeLabel(rule: RecurringRule): string {
  if (rule.type === 'transfer') return 'Transfer';
  return rule.type === 'income' ? 'Income' : 'Expense';
}

export default function Recurring() {
  const router = useRouter();
  const { rules, loading, notice, clearNotice, updateRule, deleteRule } = useRecurring();
  const { getAccount } = useAccounts();
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleToggle = async (rule: RecurringRule) => {
    if (busyId) return;
    setBusyId(rule.id);
    try {
      await updateRule(rule.id, { enabled: !rule.enabled });
    } catch {
      Alert.alert("Couldn't update rule", 'Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (rule: RecurringRule) => {
    if (busyId) return;
    Alert.alert('Delete recurring rule?', 'Future transactions will no longer be created.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setBusyId(rule.id);
            try {
              await deleteRule(rule.id);
            } catch {
              Alert.alert("Couldn't delete rule", 'Please try again.');
            } finally {
              setBusyId(null);
            }
          })();
        },
      },
    ]);
  };

  return (
    <View className="flex-1 bg-[#F6FAF7] px-6 pt-14">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => router.back()}
            className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white"
            accessibilityLabel="Go back"
            accessibilityRole="button">
            <ArrowLeft size={21} color="#173F35" />
          </Pressable>
          <Text className="text-3xl font-extrabold text-[#173F35]">Recurring</Text>
        </View>
        <Pressable
          className="h-12 w-12 items-center justify-center rounded-full bg-[#173F35]"
          onPress={() => router.push('/recurring/add')}
          accessibilityLabel="Add recurring rule"
          accessibilityRole="button">
          <Plus size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 24 }}>
        {notice ? (
          <View className="mb-4 flex-row items-center justify-between rounded-2xl bg-[#E5F0E8] px-4 py-3">
            <View className="flex-1 pr-2">
              <Text className="text-sm font-bold text-[#173F35]">Recurring entries added</Text>
              <Text className="mt-0.5 text-xs text-[#4E7B61]">
                Recorded {notice.count} scheduled{' '}
                {notice.count === 1 ? 'transaction' : 'transactions'}.
              </Text>
            </View>
            <Pressable
              onPress={clearNotice}
              className="h-8 w-8 items-center justify-center rounded-full"
              accessibilityRole="button"
              accessibilityLabel="Dismiss notice">
              <X size={16} color="#4E7B61" />
            </Pressable>
          </View>
        ) : null}

        {loading ? (
          <View className="mt-12 items-center">
            <ActivityIndicator size="large" color="#173F35" />
          </View>
        ) : rules.length === 0 ? (
          <View className="mt-8 items-center rounded-[28px] border border-gray-100 bg-white px-6 py-10">
            <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
              <Repeat size={30} color="#173F35" />
            </View>
            <Text className="mt-5 text-lg font-bold text-[#173F35]">No recurring rules yet</Text>
            <Text className="mt-2 text-center text-sm leading-6 text-gray-500">
              Schedule rent, salary, or savings transfers so PennyWise records them for you.
            </Text>
            <Pressable
              onPress={() => router.push('/recurring/add')}
              className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#173F35]"
              accessibilityRole="button"
              accessibilityLabel="Create your first rule">
              <Text className="text-base font-semibold text-white">Create Rule</Text>
            </Pressable>
          </View>
        ) : (
          <View>
            {rules.map((rule) => {
              const accountName = getAccount(rule.accountId)?.name ?? 'Deleted account';
              const toAccountName = rule.toAccountId
                ? (getAccount(rule.toAccountId)?.name ?? 'Deleted account')
                : undefined;
              const amountColor =
                rule.type === 'income'
                  ? 'text-[#1B7A4B]'
                  : rule.type === 'expense'
                    ? 'text-[#C0392B]'
                    : 'text-[#173F35]';
              return (
                <View
                  key={rule.id}
                  className="mb-4 rounded-[26px] border border-gray-100 bg-white p-5">
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 pr-3">
                      <View className="flex-row items-center gap-2">
                        <Text className="text-xs font-bold uppercase tracking-[1px] text-[#71917C]">
                          {typeLabel(rule)}
                        </Text>
                        <View
                          className={`rounded-full px-2 py-0.5 ${
                            rule.enabled ? 'bg-[#E5F0E8]' : 'bg-gray-100'
                          }`}>
                          <Text
                            className={`text-[10px] font-bold ${
                              rule.enabled ? 'text-[#1B7A4B]' : 'text-gray-500'
                            }`}>
                            {rule.enabled ? 'ACTIVE' : 'PAUSED'}
                          </Text>
                        </View>
                      </View>
                      <Text className={`mt-2 text-2xl font-extrabold ${amountColor}`}>
                        {formatAmount(rule.amount)}
                      </Text>
                      <Text className="mt-1 text-sm font-semibold text-[#173F35]">
                        {rule.note || rule.category || frequencyLabel(rule)}
                      </Text>
                    </View>
                    <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F0E8]">
                      <Repeat size={20} color="#173F35" />
                    </View>
                  </View>

                  <View className="mt-4 rounded-2xl bg-[#F6FAF7] px-4 py-3">
                    <Text className="text-sm font-semibold text-[#173F35]">
                      {frequencyLabel(rule)}
                    </Text>
                    <Text className="mt-1 text-xs text-gray-500">
                      {toAccountName ? `${accountName} → ${toAccountName}` : accountName}
                      {rule.category ? ` • ${rule.category}` : ''}
                    </Text>
                    <Text className="mt-1 text-xs text-[#4E7B61]">
                      Next run: {rule.nextRunDate}
                      {rule.lastAppliedDate ? ` • Last: ${rule.lastAppliedDate}` : ''}
                    </Text>
                  </View>

                  <View className="mt-4 flex-row gap-2">
                    <Pressable
                      onPress={() =>
                        router.push({ pathname: '/recurring/[id]', params: { id: rule.id } })
                      }
                      disabled={busyId === rule.id}
                      className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border border-gray-200 bg-white py-2.5"
                      accessibilityRole="button"
                      accessibilityLabel={`Edit ${rule.note || typeLabel(rule)}`}>
                      <Pencil size={15} color="#173F35" />
                      <Text className="text-xs font-bold text-[#173F35]">Edit</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => void handleToggle(rule)}
                      disabled={busyId === rule.id}
                      className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border border-gray-200 bg-white py-2.5"
                      accessibilityRole="button"
                      accessibilityLabel={`${rule.enabled ? 'Pause' : 'Resume'} ${rule.note || typeLabel(rule)}`}>
                      {rule.enabled ? (
                        <Pause size={15} color="#173F35" />
                      ) : (
                        <Play size={15} color="#173F35" />
                      )}
                      <Text className="text-xs font-bold text-[#173F35]">
                        {rule.enabled ? 'Pause' : 'Resume'}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleDelete(rule)}
                      disabled={busyId === rule.id}
                      className="w-12 items-center justify-center rounded-2xl border border-[#F3D6D6] bg-[#FDECEC]"
                      accessibilityRole="button"
                      accessibilityLabel={`Delete ${rule.note || typeLabel(rule)}`}>
                      <Trash2 size={16} color="#C0392B" />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
