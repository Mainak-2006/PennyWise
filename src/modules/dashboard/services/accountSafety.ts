/** Pure helpers for deciding whether an account can be deleted safely. */

export type AccountReference = {
  accountId: string;
  toAccountId?: string;
};

/** Counts transactions where the account is the source or a transfer destination. */
export function countLinkedTransactions<T extends AccountReference>(
  transactions: readonly T[],
  accountId: string
): number {
  return transactions.filter(
    (item) => item.accountId === accountId || item.toAccountId === accountId
  ).length;
}

/** Counts recurring rules where the account is the source or a transfer destination. */
export function countLinkedRecurringRules<T extends AccountReference>(
  rules: readonly T[],
  accountId: string
): number {
  return countLinkedTransactions(rules, accountId);
}

export function canDeleteAccount<T extends AccountReference>(
  transactions: readonly T[],
  accountId: string,
  recurringRules: readonly AccountReference[] = []
): boolean {
  return (
    countLinkedTransactions(transactions, accountId) === 0 &&
    countLinkedRecurringRules(recurringRules, accountId) === 0
  );
}
