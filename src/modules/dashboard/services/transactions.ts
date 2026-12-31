export const TRANSACTIONS_STORAGE_KEY = 'pennywise_transactions';

async function getAsyncStorage() {
  const mod = await import('@react-native-async-storage/async-storage');
  return (mod.default ?? mod) as {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
  };
}
export const DEFAULT_CURRENCY = '₹';

export const TRANSACTION_TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number]['value'];

export const CATEGORIES: Record<'income' | 'expense', readonly string[]> = {
  expense: ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Entertainment', 'Other'],
  income: ['Salary', 'Freelance', 'Gift', 'Refund', 'Other'],
};

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number;
  accountId: string;
  toAccountId?: string;
  category: string;
  note: string;
  date: string; // YYYY-MM-DD (local calendar date)
  createdAt: string;
};

export type NewTransaction = Omit<Transaction, 'id' | 'createdAt'> & { id?: string };

export type BalanceDelta = { accountId: string; delta: number };

export function isTransactionType(value: string): value is TransactionType {
  return TRANSACTION_TYPES.some((item) => item.value === value);
}

export function formatAmount(amount: number, currency = DEFAULT_CURRENCY): string {
  const sign = amount < 0 ? '-' : '';
  const [whole, fraction] = Math.abs(amount).toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}${currency}${grouped}.${fraction}`;
}

export function formatSignedAmount(
  transaction: Pick<Transaction, 'type' | 'amount'>,
  currency = DEFAULT_CURRENCY
): string {
  if (transaction.type === 'income') return `+${formatAmount(transaction.amount, currency)}`;
  if (transaction.type === 'expense') return `-${formatAmount(transaction.amount, currency)}`;
  return formatAmount(transaction.amount, currency);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(date: string): string {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return `${parsed.getDate()} ${MONTHS[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

export function todayISODate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${parsed.getFullYear()}-${month}-${day}` === value;
}

export function createTransaction(input: NewTransaction): Transaction {
  const { id, ...fields } = input;
  return {
    ...fields,
    category: fields.type === 'transfer' ? '' : fields.category,
    toAccountId: fields.type === 'transfer' ? fields.toAccountId : undefined,
    note: fields.note.trim(),
    id: id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
}

/** Deltas to apply to account balances. sign = 1 when adding, -1 when reversing. */
export function getBalanceDeltas(transaction: Transaction, sign: 1 | -1): BalanceDelta[] {
  if (transaction.type === 'transfer') {
    if (!transaction.toAccountId || transaction.toAccountId === transaction.accountId) return [];
    return [
      { accountId: transaction.accountId, delta: -transaction.amount * sign },
      { accountId: transaction.toAccountId, delta: transaction.amount * sign },
    ];
  }

  return [
    {
      accountId: transaction.accountId,
      delta: (transaction.type === 'income' ? 1 : -1) * transaction.amount * sign,
    },
  ];
}

export async function loadTransactions(): Promise<Transaction[]> {
  try {
    const AsyncStorage = await getAsyncStorage();
    const raw = await AsyncStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is Transaction =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.type === 'string' &&
        isTransactionType(item.type) &&
        typeof item.amount === 'number' &&
        Number.isFinite(item.amount) &&
        typeof item.accountId === 'string' &&
        typeof item.category === 'string' &&
        typeof item.note === 'string' &&
        typeof item.date === 'string' &&
        typeof item.createdAt === 'string'
    );
  } catch {
    return [];
  }
}

export async function persistTransactions(transactions: Transaction[]): Promise<void> {
  const AsyncStorage = await getAsyncStorage();
  await AsyncStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions));
}

export function sortTransactions(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
}

export function groupTransactionsByDate(transactions: Transaction[]): {
  date: string;
  items: Transaction[];
}[] {
  const groups: { date: string; items: Transaction[] }[] = [];
  for (const transaction of sortTransactions(transactions)) {
    const last = groups[groups.length - 1];
    if (last && last.date === transaction.date) {
      last.items.push(transaction);
    } else {
      groups.push({ date: transaction.date, items: [transaction] });
    }
  }
  return groups;
}
