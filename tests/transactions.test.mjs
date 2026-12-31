import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createTransaction,
  formatAmount,
  formatSignedAmount,
  getBalanceDeltas,
  groupTransactionsByDate,
  isValidISODate,
  sortTransactions,
} from '../src/modules/dashboard/services/transactions.ts';

test('getBalanceDeltas handles expense, income, and transfer', () => {
  const base = {
    id: 't1',
    amount: 100,
    accountId: 'acc-1',
    category: 'Food',
    note: '',
    date: '2026-12-01',
    createdAt: '2026-12-01T00:00:00.000Z',
  };

  assert.deepEqual(getBalanceDeltas({ ...base, type: 'expense' }, 1), [
    { accountId: 'acc-1', delta: -100 },
  ]);
  assert.deepEqual(getBalanceDeltas({ ...base, type: 'income' }, 1), [
    { accountId: 'acc-1', delta: 100 },
  ]);
  assert.deepEqual(
    getBalanceDeltas({ ...base, type: 'transfer', toAccountId: 'acc-2', category: '' }, 1),
    [
      { accountId: 'acc-1', delta: -100 },
      { accountId: 'acc-2', delta: 100 },
    ]
  );
  // reverse sign
  assert.deepEqual(getBalanceDeltas({ ...base, type: 'expense' }, -1), [
    { accountId: 'acc-1', delta: 100 },
  ]);
  // invalid/self transfer yields no deltas
  assert.deepEqual(
    getBalanceDeltas({ ...base, type: 'transfer', toAccountId: 'acc-1', category: '' }, 1),
    []
  );
});

test('createTransaction preserves explicit id and normalizes fields', () => {
  const tx = createTransaction({
    id: 'fixed-id',
    type: 'transfer',
    amount: 50,
    accountId: 'acc-1',
    toAccountId: 'acc-2',
    category: 'ShouldClear',
    note: '  Move  ',
    date: '2026-12-01',
  });
  assert.equal(tx.id, 'fixed-id');
  assert.equal(tx.category, '');
  assert.equal(tx.toAccountId, 'acc-2');
  assert.equal(tx.note, 'Move');
  assert.ok(tx.createdAt);

  const expense = createTransaction({
    type: 'expense',
    amount: 25,
    accountId: 'acc-1',
    toAccountId: 'acc-2',
    category: 'Food',
    note: 'x',
    date: '2026-12-01',
  });
  assert.equal(expense.toAccountId, undefined);
  assert.match(expense.id, /\d+-/);
});

test('sort and group transactions by date desc then createdAt desc', () => {
  const items = [
    { id: 'a', type: 'expense', amount: 1, accountId: 'a1', category: 'Food', note: '', date: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z' },
    { id: 'b', type: 'expense', amount: 1, accountId: 'a1', category: 'Food', note: '', date: '2026-12-03', createdAt: '2026-12-03T10:00:00.000Z' },
    { id: 'c', type: 'expense', amount: 1, accountId: 'a1', category: 'Food', note: '', date: '2026-12-01', createdAt: '2026-12-01T12:00:00.000Z' },
  ];
  assert.deepEqual(sortTransactions(items).map((t) => t.id), ['b', 'c', 'a']);
  const groups = groupTransactionsByDate(items);
  assert.deepEqual(groups.map((g) => g.date), ['2026-12-03', '2026-12-01']);
  assert.deepEqual(groups[1].items.map((t) => t.id), ['c', 'a']);
});

test('format helpers and date validation', () => {
  assert.equal(formatAmount(1234.5), '₹1,234.50');
  assert.equal(formatSignedAmount({ type: 'income', amount: 10 }), '+₹10.00');
  assert.equal(formatSignedAmount({ type: 'expense', amount: 10 }), '-₹10.00');
  assert.equal(formatSignedAmount({ type: 'transfer', amount: 10 }), '₹10.00');
  assert.equal(isValidISODate('2026-12-01'), true);
  assert.equal(isValidISODate('2026-2-1'), false);
  assert.equal(isValidISODate('not-a-date'), false);
});
