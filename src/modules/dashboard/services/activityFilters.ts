import type { Transaction, TransactionType } from '@services/transactions';

/**
 * Pure helpers for Activity search/filtering.
 * Intentionally has zero runtime imports so it can run under `node --test`.
 */

export const ACTIVITY_TRANSACTION_TYPES = ['expense', 'income', 'transfer'] as const;

export type ActivityFilterInput = {
  query: string;
  type: TransactionType | '';
  accountId: string;
  category: string;
  month: string; // YYYY-MM
};

export type ActivityFilterParams = Record<string, string | string[] | undefined>;

export type ActivityAccountRef = {
  id: string;
  name: string;
};

const EMPTY_FILTERS: ActivityFilterInput = {
  query: '',
  type: '',
  accountId: '',
  category: '',
  month: '',
};

function isTransactionType(value: string): value is TransactionType {
  return (ACTIVITY_TRANSACTION_TYPES as readonly string[]).includes(value);
}

function readParam(params: ActivityFilterParams, key: keyof ActivityFilterInput): string {
  const value = params[key];
  const text = Array.isArray(value) ? value[0] : value;
  return typeof text === 'string' ? text.trim() : '';
}

export function parseActivityFilterParams(params: ActivityFilterParams): ActivityFilterInput {
  const type = readParam(params, 'type');
  const month = readParam(params, 'month');
  return {
    query: readParam(params, 'query'),
    type: isTransactionType(type) ? type : '',
    accountId: readParam(params, 'accountId'),
    category: readParam(params, 'category'),
    month: /^\d{4}-\d{2}$/.test(month) ? month : '',
  };
}

export function buildActivityFilterParams(filters: ActivityFilterInput): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.query.trim()) params.query = filters.query.trim();
  if (filters.type) params.type = filters.type;
  if (filters.accountId) params.accountId = filters.accountId;
  if (filters.category) params.category = filters.category;
  if (filters.month) params.month = filters.month;
  return params;
}

export function hasActiveFilters(filters: ActivityFilterInput): boolean {
  return Object.values(buildActivityFilterParams(filters)).length > 0;
}

export function clearActivityFilters(): ActivityFilterInput {
  return { ...EMPTY_FILTERS };
}

/** Filters transactions by month, type, account (including transfers in/out), category, and text. */
export function filterActivityTransactions<T extends Transaction>(
  transactions: readonly T[],
  filters: ActivityFilterInput,
  accounts: readonly ActivityAccountRef[] = []
): T[] {
  const accountNames = new Map(
    accounts.map((account) => [account.id, account.name.trim().toLowerCase()])
  );
  const query = filters.query.trim().toLowerCase();

  return transactions.filter((item) => {
    if (filters.month && item.date.slice(0, 7) !== filters.month) return false;
    if (filters.type && item.type !== filters.type) return false;
    if (
      filters.accountId &&
      item.accountId !== filters.accountId &&
      item.toAccountId !== filters.accountId
    ) {
      return false;
    }
    if (filters.category && (item.category || 'Other') !== filters.category) return false;

    if (query) {
      const haystack = [
        item.note,
        item.category,
        accountNames.get(item.accountId) ?? '',
        item.toAccountId ? (accountNames.get(item.toAccountId) ?? '') : '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

export function getActivityTotals(transactions: readonly Transaction[]): {
  income: number;
  expense: number;
} {
  let income = 0;
  let expense = 0;
  for (const item of transactions) {
    if (item.type === 'income') income += item.amount;
    if (item.type === 'expense') expense += item.amount;
  }
  return { income, expense };
}
