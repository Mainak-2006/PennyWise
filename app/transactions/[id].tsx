import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Pencil, Receipt, Trash2 } from 'lucide-react-native';

import { PinVerificationDialog } from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { useAccounts } from '@components/ui/AccountsProvider';
import { useTransactions } from '@components/ui/TransactionsProvider';
import { formatDate, formatSignedAmount } from '@services/transactions';

const TYPE_LABEL = {
  income: 'Income',
  expense: 'Expense',
  transfer: 'Transfer',
} as const;

const TYPE_COLOR = {
  income: '#1B7A4B',
  expense: '#C0392B',
  transfer: '#2F5C9E',
} as const;

export default function TransactionDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loading, getTransaction, deleteTransaction } = useTransactions();
  const { getAccount } = useAccounts();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteError, setShowDeleteError] = useState(false);

  const transaction = id ? getTransaction(id) : undefined;
  const account = transaction ? getAccount(transaction.accountId) : undefined;
  const toAccount = transaction?.toAccountId ? getAccount(transaction.toAccountId) : undefined;

  const confirmDelete = () => {
    if (!transaction || isDeleting) return;

    Alert.alert(
      'Delete transaction?',
      'The linked account balance will be adjusted back automatically.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void handleDelete();
          },
        },
      ]
    );
  };

  const handleDelete = async () => {
    if (!transaction) return;
    setIsDeleting(true);
    try {
      await deleteTransaction(transaction.id);
      router.replace('/(tabs)/activity');
    } catch {
      setShowDeleteError(true);
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F6FAF7]">
        <ActivityIndicator size="large" color="#173F35" />
      </View>
    );
  }

  if (!transaction) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F6FAF7] px-6">
        <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
          <Receipt size={30} color="#173F35" />
        </View>
        <Text className="mt-5 text-xl font-bold text-[#173F35]">Transaction not found</Text>
        <Text className="mt-2 text-center text-sm text-gray-500">
          This transaction may have been removed.
        </Text>
        <Pressable
          onPress={() => router.replace('/(tabs)/activity')}
          className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#173F35]"
          accessibilityRole="button"
          accessibilityLabel="Back to activity">
          <Text className="text-base font-semibold text-white">Back to Activity</Text>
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
          <Text className="text-3xl font-extrabold text-[#173F35]">Transaction Details</Text>
        </View>

        <View className="mt-8 rounded-[28px] bg-[#173F35] p-6">
          <Text className="text-sm font-medium text-[#B7D5C4]">{TYPE_LABEL[transaction.type]}</Text>
          <Text className="mt-2 text-4xl font-extrabold text-white">
            {formatSignedAmount(transaction)}
          </Text>
          <Text className="mt-3 text-sm text-[#B7D5C4]">{transaction.note || 'No note added'}</Text>
        </View>

        <View className="mt-6 overflow-hidden rounded-3xl border border-gray-100 bg-white">
          <View className="flex-row items-center justify-between border-b border-gray-100 px-5 py-4">
            <Text className="text-sm text-gray-500">Type</Text>
            <Text className="text-sm font-semibold" style={{ color: TYPE_COLOR[transaction.type] }}>
              {TYPE_LABEL[transaction.type]}
            </Text>
          </View>
          <View className="flex-row items-center justify-between border-b border-gray-100 px-5 py-4">
            <Text className="text-sm text-gray-500">
              {transaction.type === 'transfer' ? 'From account' : 'Account'}
            </Text>
            <Text className="text-sm font-semibold text-[#173F35]">
              {account?.name ?? 'Unknown account'}
            </Text>
          </View>
          {transaction.type === 'transfer' && (
            <View className="flex-row items-center justify-between border-b border-gray-100 px-5 py-4">
              <Text className="text-sm text-gray-500">To account</Text>
              <Text className="text-sm font-semibold text-[#173F35]">
                {toAccount?.name ?? 'Unknown account'}
              </Text>
            </View>
          )}
          {transaction.type !== 'transfer' && (
            <View className="flex-row items-center justify-between border-b border-gray-100 px-5 py-4">
              <Text className="text-sm text-gray-500">Category</Text>
              <Text className="text-sm font-semibold text-[#173F35]">
                {transaction.category || 'Other'}
              </Text>
            </View>
          )}
          <View className="flex-row items-center justify-between px-5 py-4">
            <Text className="text-sm text-gray-500">Date</Text>
            <Text className="text-sm font-semibold text-[#173F35]">
              {formatDate(transaction.date)}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() =>
            router.push({ pathname: '/transactions/edit/[id]', params: { id: transaction.id } })
          }
          className="mt-8 h-14 w-full flex-row items-center justify-center gap-2 rounded-2xl bg-[#173F35]"
          accessibilityRole="button"
          accessibilityLabel="Edit transaction">
          <Pencil size={18} color="#FFFFFF" />
          <Text className="text-base font-bold text-white">Edit Transaction</Text>
        </Pressable>

        <Pressable
          onPress={confirmDelete}
          disabled={isDeleting}
          className={`mt-3 h-14 w-full flex-row items-center justify-center gap-2 rounded-2xl border border-[#F3D6D6] bg-[#FDECEC] ${
            isDeleting ? 'opacity-60' : ''
          }`}
          accessibilityRole="button"
          accessibilityLabel="Delete transaction">
          <Trash2 size={19} color="#C0392B" />
          <Text className="text-base font-bold text-[#C0392B]">
            {isDeleting ? 'Deleting...' : 'Delete Transaction'}
          </Text>
        </Pressable>
      </View>

      <PinVerificationDialog
        visible={showDeleteError}
        status="error"
        title="Couldn't delete transaction"
        message="Something went wrong while deleting this transaction. Please try again."
        onAction={() => setShowDeleteError(false)}
        onDismiss={() => setShowDeleteError(false)}
      />
    </ScrollView>
  );
}
