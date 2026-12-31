import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import { useAccounts } from '@components/ui/AccountsProvider';
import {
  createTransaction,
  getBalanceDeltas,
  loadTransactions,
  persistTransactions,
  type NewTransaction,
  type Transaction,
} from '@services/transactions';

type TransactionsContextValue = {
  transactions: Transaction[];
  loading: boolean;
  getTransaction: (id: string) => Transaction | undefined;
  addTransaction: (input: NewTransaction) => Promise<Transaction>;
  updateTransaction: (id: string, input: NewTransaction) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
};

const TransactionsContext = createContext<TransactionsContextValue | null>(null);

export function TransactionsProvider({ children }: PropsWithChildren) {
  const { applyBalanceDeltas } = useAccounts();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const transactionsRef = useRef<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    void loadTransactions().then((stored) => {
      if (!mounted) return;
      transactionsRef.current = stored;
      setTransactions(stored);
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, []);

  /** Applies an update optimistically and rolls back if persistence fails. */
  const commit = useCallback(async (updated: Transaction[]) => {
    const previous = transactionsRef.current;
    transactionsRef.current = updated;
    setTransactions(updated);
    try {
      await persistTransactions(updated);
    } catch {
      transactionsRef.current = previous;
      setTransactions(previous);
      throw new Error('Unable to save transactions');
    }
  }, []);

  const getTransaction = useCallback(
    (id: string) => transactions.find((transaction) => transaction.id === id),
    [transactions]
  );

  const addTransaction = useCallback(
    async (input: NewTransaction) => {
      const transaction = createTransaction(input);
      const deltas = getBalanceDeltas(transaction, 1);

      try {
        if (deltas.length > 0) await applyBalanceDeltas(deltas);
        await commit([transaction, ...transactionsRef.current]);
        return transaction;
      } catch {
        if (deltas.length > 0) {
          await applyBalanceDeltas(getBalanceDeltas(transaction, -1)).catch(() => {});
        }
        throw new Error('Unable to save transaction');
      }
    },
    [commit, applyBalanceDeltas]
  );

  const updateTransaction = useCallback(
    async (id: string, input: NewTransaction) => {
      const previous = transactionsRef.current.find((transaction) => transaction.id === id);
      if (!previous) throw new Error('Transaction not found');

      const next = createTransaction(input);
      const combinedDeltas = [
        ...getBalanceDeltas(previous, -1),
        ...getBalanceDeltas({ ...next, id }, 1),
      ];
      const updated = transactionsRef.current.map((transaction) =>
        transaction.id === id ? { ...next, id, createdAt: previous.createdAt } : transaction
      );

      try {
        if (combinedDeltas.length > 0) await applyBalanceDeltas(combinedDeltas);
        await commit(updated);
      } catch {
        if (combinedDeltas.length > 0) {
          await applyBalanceDeltas(
            combinedDeltas.map((item) => ({ ...item, delta: -item.delta }))
          ).catch(() => {});
        }
        throw new Error('Unable to update transaction');
      }
    },
    [commit, applyBalanceDeltas]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      const previous = transactionsRef.current.find((transaction) => transaction.id === id);
      if (!previous) return;

      const deltas = getBalanceDeltas(previous, -1);

      try {
        if (deltas.length > 0) await applyBalanceDeltas(deltas);
        await commit(transactionsRef.current.filter((transaction) => transaction.id !== id));
      } catch {
        if (deltas.length > 0) {
          await applyBalanceDeltas(deltas.map((item) => ({ ...item, delta: -item.delta }))).catch(
            () => {}
          );
        }
        throw new Error('Unable to delete transaction');
      }
    },
    [commit, applyBalanceDeltas]
  );

  const value = useMemo(
    () => ({
      transactions,
      loading,
      getTransaction,
      addTransaction,
      updateTransaction,
      deleteTransaction,
    }),
    [transactions, loading, getTransaction, addTransaction, updateTransaction, deleteTransaction]
  );

  return <TransactionsContext.Provider value={value}>{children}</TransactionsContext.Provider>;
}

export function useTransactions(): TransactionsContextValue {
  const context = useContext(TransactionsContext);
  if (!context) {
    throw new Error('useTransactions must be used within TransactionsProvider');
  }
  return context;
}
