import type { Transaction } from './transactions.ts';

/** Filters transactions where the account is the source or a transfer destination. */
export function getAccountTransactions<T extends Pick<Transaction, 'accountId' | 'toAccountId'>>(
  transactions: readonly T[],
  accountId: string
): T[] {
  return transactions.filter(
    (item) => item.accountId === accountId || item.toAccountId === accountId
  );
}

export type AccountActivityTotals = {
  moneyIn: number;
  moneyOut: number;
};

/**
 * Account-perspective totals.
 * Money in = income into this account + transfers received.
 * Money out = expenses from this account + transfers sent.
 */
export function getAccountActivityTotals(
  transactions: readonly Pick<Transaction, 'type' | 'amount' | 'accountId' | 'toAccountId'>[],
  accountId: string
): AccountActivityTotals {
  let moneyIn = 0;
  let moneyOut = 0;

  for (const item of transactions) {
    if (item.type === 'income' && item.accountId === accountId) {
      moneyIn += item.amount;
    } else if (item.type === 'expense' && item.accountId === accountId) {
      moneyOut += item.amount;
    } else if (item.type === 'transfer') {
      if (item.accountId === accountId) moneyOut += item.amount;
      if (item.toAccountId === accountId) moneyIn += item.amount;
    }
  }

  return { moneyIn, moneyOut };
}
