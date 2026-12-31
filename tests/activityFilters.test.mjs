import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildActivityFilterParams,
  clearActivityFilters,
  filterActivityTransactions,
  getActivityTotals,
  hasActiveFilters,
  parseActivityFilterParams,
} from '../src/modules/dashboard/services/activityFilters.ts';

const ACCOUNTS = [
  { id: 'acc-1', name: 'Main Bank' },
  { id: 'acc-2', name: 'Cash Wallet' },
];

const TRANSACTIONS = [
  {
    id: 't1',
    type: 'expense',
    amount: 120,
    accountId: 'acc-1',
    category: 'Food',
    note: 'Lunch with Sam',
    date: '2026-12-03',
    createdAt: '2026-12-03T10:00:00.000Z',
  },
  {
    id: 't2',
    type: 'income',
    amount: 2000,
    accountId: 'acc-1',
    category: 'Salary',
    note: 'December salary',
    date: '2026-12-01',
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 't3',
    type: 'transfer',
    amount: 300,
    accountId: 'acc-1',
    toAccountId: 'acc-2',
    category: '',
    note: 'Move to wallet',
    date: '2026-11-20',
    createdAt: '2026-11-20T10:00:00.000Z',
  },
  {
    id: 't4',
    type: 'expense',
    amount: 50,
    accountId: 'acc-2',
    category: 'Transport',
    note: 'Bus fare',
    date: '2026-11-21',
    createdAt: '2026-11-21T10:00:00.000Z',
  },
];

const NO_FILTERS = clearActivityFilters();

test('parseActivityFilterParams normalizes URL params and ignores invalid values', () => {
  assert.deepEqual(
    parseActivityFilterParams({
      query: '  lunch  ',
      type: 'expense',
      accountId: 'acc-1',
      category: 'Food',
      month: '2026-12',
    }),
    { query: 'lunch', type: 'expense', accountId: 'acc-1', category: 'Food', month: '2026-12' }
  );
  assert.deepEqual(
    parseActivityFilterParams({ type: 'bogus', month: 'not-a-month', query: ['  ', 'x'] }),
    NO_FILTERS
  );
});

test('buildActivityFilterParams only includes active filters', () => {
  assert.deepEqual(buildActivityFilterParams(NO_FILTERS), {});
  assert.equal(hasActiveFilters(NO_FILTERS), false);
  assert.deepEqual(
    buildActivityFilterParams({ ...NO_FILTERS, query: '  bus  ', type: 'expense' }),
    { query: 'bus', type: 'expense' }
  );
  assert.equal(hasActiveFilters({ ...NO_FILTERS, month: '2026-12' }), true);
});

test('filterActivityTransactions combines month, type, account, category, and query', () => {
  const ids = (filters) =>
    filterActivityTransactions(TRANSACTIONS, filters, ACCOUNTS).map((item) => item.id);

  assert.deepEqual(ids(NO_FILTERS), ['t1', 't2', 't3', 't4']);
  assert.deepEqual(ids({ ...NO_FILTERS, month: '2026-12' }), ['t1', 't2']);
  assert.deepEqual(ids({ ...NO_FILTERS, type: 'expense' }), ['t1', 't4']);
  assert.deepEqual(ids({ ...NO_FILTERS, category: 'Food' }), ['t1']);
  assert.deepEqual(ids({ ...NO_FILTERS, category: 'Other' }), ['t3']);
});

test('account filter includes transfers in and out, search matches notes and account names', () => {
  const ids = (filters) =>
    filterActivityTransactions(TRANSACTIONS, filters, ACCOUNTS).map((item) => item.id);

  assert.deepEqual(ids({ ...NO_FILTERS, accountId: 'acc-2' }), ['t3', 't4']);
  assert.deepEqual(ids({ ...NO_FILTERS, query: 'SALARY' }), ['t2']);
  assert.deepEqual(ids({ ...NO_FILTERS, query: 'cash wallet' }), ['t3', 't4']);
  assert.deepEqual(ids({ ...NO_FILTERS, query: 'main bank', type: 'transfer' }), ['t3']);
  assert.deepEqual(ids({ ...NO_FILTERS, query: 'does-not-exist' }), []);
});

test('getActivityTotals sums only income and expense (transfers excluded)', () => {
  assert.deepEqual(getActivityTotals(TRANSACTIONS), { income: 2000, expense: 170 });
});
