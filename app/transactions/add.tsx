import { useLocalSearchParams, useRouter } from 'expo-router';

import { TransactionForm } from '@components/ui/TransactionForm';
import { useTransactions } from '@components/ui/TransactionsProvider';
import type { TransactionType } from '@services/transactions';

type AddTransactionParams = {
  accountId?: string;
  type?: string;
};

const VALID_TYPES = new Set<TransactionType>(['expense', 'income', 'transfer']);

export default function AddTransaction() {
  const router = useRouter();
  const params = useLocalSearchParams<AddTransactionParams>();
  const { addTransaction } = useTransactions();

  const initialType =
    typeof params.type === 'string' && VALID_TYPES.has(params.type as TransactionType)
      ? (params.type as TransactionType)
      : undefined;
  const initialAccountId = typeof params.accountId === 'string' ? params.accountId : undefined;

  return (
    <TransactionForm
      title="Add Transaction"
      description="Record income, an expense, or a transfer between accounts."
      submitLabel="Save Transaction"
      initialType={initialType}
      initialAccountId={initialAccountId}
      onCancel={() => router.back()}
      onSubmit={async (values) => {
        await addTransaction(values);
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(tabs)/activity');
        }
      }}
    />
  );
}
