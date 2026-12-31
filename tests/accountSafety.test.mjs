import assert from 'node:assert/strict';
import test from 'node:test';

import {
  canDeleteAccount,
  countLinkedRecurringRules,
  countLinkedTransactions,
} from '../src/modules/dashboard/services/accountSafety.ts';

const TRANSACTIONS = [
  { id: 't1', accountId: 'acc-1', category: 'Food', amount: 100 },
  { id: 't2', accountId: 'acc-2', toAccountId: 'acc-1', category: '', amount: 250 },
  { id: 't3', accountId: 'acc-2', category: 'Transport', amount: 80 },
];

test('countLinkedTransactions counts both source and transfer destination references', () => {
  assert.equal(countLinkedTransactions(TRANSACTIONS, 'acc-1'), 2);
  assert.equal(countLinkedTransactions(TRANSACTIONS, 'acc-2'), 2);
  assert.equal(countLinkedTransactions(TRANSACTIONS, 'acc-3'), 0);
});

test('canDeleteAccount only allows accounts with no linked transactions', () => {
  assert.equal(canDeleteAccount(TRANSACTIONS, 'acc-1'), false);
  assert.equal(canDeleteAccount(TRANSACTIONS, 'acc-3'), true);
  assert.equal(canDeleteAccount([], 'acc-1'), true);
});

test('canDeleteAccount also blocks accounts referenced by recurring rules', () => {
  const rules = [
    { accountId: 'acc-3', toAccountId: undefined },
    { accountId: 'acc-2', toAccountId: 'acc-3' },
  ];
  assert.equal(countLinkedRecurringRules(rules, 'acc-3'), 2);
  assert.equal(canDeleteAccount(TRANSACTIONS, 'acc-3', rules), false);
  assert.equal(canDeleteAccount(TRANSACTIONS, 'acc-3', []), true);
});
