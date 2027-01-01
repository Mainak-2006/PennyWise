import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Pencil, Plus, Receipt, Repeat, Trash2, Wallet } from 'lucide-react-native';

import { PinVerificationDialog } from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { AccountTypeIcon } from '@components/ui/AccountTypeIcon';
import { useAccounts } from '@components/ui/AccountsProvider';
import { useRecurring } from '@components/ui/RecurringProvider';
import { TransactionRow } from '@components/ui/TransactionRow';
import { useTransactions } from '@components/ui/TransactionsProvider';
import { formatAmount, getAccountTypeLabel } from '@services/accounts';
import { getAccountActivityTotals, getAccountTransactions } from '@services/accountHistory';
import { countLinkedRecurringRules, countLinkedTransactions } from '@services/accountSafety';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export default function AccountDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loading: accountsLoading, getAccount, deleteAccount } = useAccounts();
  const { loading: transactionsLoading, transactions } = useTransactions();
  const { loading: recurringLoading, rules } = useRecurring();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteError, setShowDeleteError] = useState(false);
  const [showDeleteBlocked, setShowDeleteBlocked] = useState(false);

  const account = id ? getAccount(id) : undefined;
  const linkedCount = account ? countLinkedTransactions(transactions, account.id) : 0;
  const linkedRuleCount = account ? countLinkedRecurringRules(rules, account.id) : 0;
  const isBlocked = linkedCount > 0 || linkedRuleCount > 0;

  const accountTransactions = account ? getAccountTransactions(transactions, account.id) : [];
  const recentTransactions = accountTransactions.slice(0, 8);
  const totals = getAccountActivityTotals(accountTransactions, account?.id ?? '');

  const confirmDelete = () => {
    if (!account || isDeleting || transactionsLoading || recurringLoading) return;

    if (isBlocked) {
      setShowDeleteBlocked(true);
      return;
    }

    Alert.alert('Delete account?', `"${account.name}" will be removed from this device.`, [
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
    if (!account) return;
    setIsDeleting(true);
    try {
      await deleteAccount(account.id);
      router.replace('/(tabs)/wallets');
    } catch {
      setShowDeleteError(true);
    } finally {
      setIsDeleting(false);
    }
  };

  if (accountsLoading || transactionsLoading || recurringLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F6FAF7]">
        <ActivityIndicator size="large" color="#173F35" />
      </View>
    );
  }

  if (!account) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F6FAF7] px-6">
        <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
          <Wallet size={30} color="#173F35" />
        </View>
        <Text className="mt-5 text-xl font-bold text-[#173F35]">Account not found</Text>
        <Text className="mt-2 text-center text-sm text-gray-500">
          This account may have been removed.
        </Text>
        <Pressable
          onPress={() => router.replace('/(tabs)/wallets')}
          className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#173F35]"
          accessibilityRole="button"
          accessibilityLabel="Back to wallets">
          <Text className="text-base font-semibold text-white">Back to Wallets</Text>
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
          <Text className="text-3xl font-extrabold text-[#173F35]">Account Details</Text>
        </View>

        <View className="mt-8 rounded-[28px] bg-[#173F35] p-6">
          <View className="flex-row items-center gap-4">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <AccountTypeIcon type={account.type} size={26} color="#FFFFFF" />
            </View>
            <View className="flex-1">
              <Text className="text-xl font-bold text-white">{account.name}</Text>
              <Text className="mt-1 text-sm text-[#B7D5C4]">
                {getAccountTypeLabel(account.type)}
              </Text>
            </View>
          </View>

          <Text className="mt-8 text-sm font-medium text-[#B7D5C4]">Current balance</Text>
          <Text className="mt-2 text-4xl font-extrabold text-white">
            {formatAmount(account.balance, account.currency)}
          </Text>
        </View>

        <View className="mt-6 flex-row gap-3">
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/transactions/add',
                params: { accountId: account.id, type: 'expense' },
              })
            }
            className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-[#173F35] px-3 py-3.5"
            accessibilityRole="button"
            accessibilityLabel="Add transaction for this account">
            <Plus size={18} color="#FFFFFF" />
            <Text className="text-sm font-bold text-white">Add transaction</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/transactions/add',
                params: { accountId: account.id, type: 'transfer' },
              })
            }
            className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-3 py-3.5"
            accessibilityRole="button"
            accessibilityLabel="Transfer from this account">
            <Repeat size={18} color="#173F35" />
            <Text className="text-sm font-bold text-[#173F35]">Transfer</Text>
          </Pressable>
        </View>

        <View className="mt-4 flex-row gap-3">
          <View className="flex-1 rounded-[24px] bg-[#E5F0E8] p-4">
            <Text className="text-xs font-semibold text-[#4E7B61]">Money in</Text>
            <Text className="mt-2 text-xl font-extrabold text-[#1B7A4B]">
              {formatAmount(totals.moneyIn, account.currency)}
            </Text>
          </View>
          <View className="flex-1 rounded-[24px] bg-[#FDECEC] p-4">
            <Text className="text-xs font-semibold text-[#A86666]">Money out</Text>
            <Text className="mt-2 text-xl font-extrabold text-[#C0392B]">
              {formatAmount(totals.moneyOut, account.currency)}
            </Text>
          </View>
        </View>

        <View className="mt-6 overflow-hidden rounded-3xl border border-gray-100 bg-white">
          <View className="flex-row items-center justify-between border-b border-gray-100 px-5 py-4">
            <Text className="text-sm text-gray-500">Type</Text>
            <Text className="text-sm font-semibold text-[#173F35]">
              {getAccountTypeLabel(account.type)}
            </Text>
          </View>
          <View className="flex-row items-center justify-between border-b border-gray-100 px-5 py-4">
            <Text className="text-sm text-gray-500">Created</Text>
            <Text className="text-sm font-semibold text-[#173F35]">
              {formatDate(account.createdAt)}
            </Text>
          </View>
          <View className="flex-row items-center justify-between px-5 py-4">
            <Text className="text-sm text-gray-500">Last updated</Text>
            <Text className="text-sm font-semibold text-[#173F35]">
              {formatDate(account.updatedAt)}
            </Text>
          </View>
        </View>

        <View className="mt-8">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-bold text-[#173F35]">Recent activity</Text>
            {accountTransactions.length > 0 ? (
              <Pressable
                onPress={() =>
                  router.push({ pathname: '/(tabs)/activity', params: { accountId: account.id } })
                }
                accessibilityRole="button"
                accessibilityLabel="View all activity for this account">
                <Text className="text-sm font-semibold text-[#4E7B61]">View all</Text>
              </Pressable>
            ) : null}
          </View>

          {accountTransactions.length === 0 ? (
            <View className="mt-4 items-center rounded-[28px] border border-gray-100 bg-white px-6 py-8">
              <View className="h-14 w-14 items-center justify-center rounded-[20px] bg-[#E5F0E8]">
                <Receipt size={26} color="#173F35" />
              </View>
              <Text className="mt-4 text-base font-bold text-[#173F35]">No activity yet</Text>
              <Text className="mt-2 text-center text-sm leading-6 text-gray-500">
                Transactions for this account (including transfers) will show up here.
              </Text>
            </View>
          ) : (
            <View className="mt-4">
              {recentTransactions.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  accountName={getAccount(transaction.accountId)?.name}
                  toAccountName={
                    transaction.toAccountId ? getAccount(transaction.toAccountId)?.name : undefined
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
          )}
        </View>

        <Pressable
          onPress={() =>
            router.push({ pathname: '/accounts/edit/[id]', params: { id: account.id } })
          }
          className="mt-8 h-14 w-full flex-row items-center justify-center gap-2 rounded-2xl bg-[#173F35]"
          accessibilityRole="button"
          accessibilityLabel="Edit account">
          <Pencil size={18} color="#FFFFFF" />
          <Text className="text-base font-bold text-white">Edit Account</Text>
        </Pressable>

        <Pressable
          onPress={confirmDelete}
          disabled={isDeleting}
          className={`mt-3 h-14 w-full flex-row items-center justify-center gap-2 rounded-2xl border border-[#F3D6D6] bg-[#FDECEC] ${
            isDeleting ? 'opacity-60' : ''
          }`}
          accessibilityRole="button"
          accessibilityLabel="Delete account">
          <Trash2 size={19} color="#C0392B" />
          <Text className="text-base font-bold text-[#C0392B]">
            {isDeleting ? 'Deleting...' : 'Delete Account'}
          </Text>
        </Pressable>

        {isBlocked ? (
          <Text className="mt-3 text-center text-xs leading-5 text-gray-500">
            {linkedCount > 0
              ? `${linkedCount} ${linkedCount === 1 ? 'transaction uses' : 'transactions use'} this account.`
              : ''}
            {linkedCount > 0 && linkedRuleCount > 0 ? ' ' : ''}
            {linkedRuleCount > 0
              ? `${linkedRuleCount} ${linkedRuleCount === 1 ? 'recurring rule uses' : 'recurring rules use'} this account.`
              : ''}{' '}
            Remove or update them before deleting it.
          </Text>
        ) : null}
      </View>

      <PinVerificationDialog
        visible={showDeleteBlocked}
        status="error"
        title="Can't delete this account"
        message={
          linkedCount > 0
            ? `${linkedCount} ${
                linkedCount === 1 ? 'transaction is' : 'transactions are'
              } linked to this account. Delete or move those transactions first so your history stays accurate.`
            : `${linkedRuleCount} ${
                linkedRuleCount === 1 ? 'recurring rule is' : 'recurring rules are'
              } linked to this account. Delete or update those rules first.`
        }
        actionLabel="Got it"
        onAction={() => setShowDeleteBlocked(false)}
        onDismiss={() => setShowDeleteBlocked(false)}
      />

      <PinVerificationDialog
        visible={showDeleteError}
        status="error"
        title="Couldn't delete account"
        message="Something went wrong while deleting this account. Please try again."
        onAction={() => setShowDeleteError(false)}
        onDismiss={() => setShowDeleteError(false)}
      />
    </ScrollView>
  );
}
