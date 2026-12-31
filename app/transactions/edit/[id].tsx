import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Receipt } from 'lucide-react-native';

import { TransactionForm } from '@components/ui/TransactionForm';
import { useTransactions } from '@components/ui/TransactionsProvider';

export default function EditTransaction() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loading, getTransaction, updateTransaction } = useTransactions();
  const transaction = id ? getTransaction(id) : undefined;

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
    <TransactionForm
      key={transaction.id}
      title="Edit Transaction"
      description="Update the details of this transaction."
      submitLabel="Save Changes"
      initial={transaction}
      onCancel={() => router.back()}
      onSubmit={async (values) => {
        await updateTransaction(transaction.id, values);
        router.replace({ pathname: '/transactions/[id]', params: { id: transaction.id } });
      }}
    />
  );
}
