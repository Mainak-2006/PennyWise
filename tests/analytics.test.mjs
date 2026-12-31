import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildReportFileName,
  buildTransactionsCsv,
  filterTransactionsByMonth,
  formatMonthLabel,
  getCategoryTotals,
  getMonthSummary,
  getMonthlyTrend,
  shiftMonth,
} from '../src/modules/dashboard/services/analytics.ts';

const TRANSACTIONS = [
  { id: 't1', type: 'expense', amount: 100, accountId: 'acc-1', category: 'Food', note: 'Lunch', date: '2026-12-01', createdAt: '2026-12-01T00:00:00.000Z' },
  { id: 't2', type: 'expense', amount: 50, accountId: 'acc-1', category: 'Food', note: 'Snack', date: '2026-12-02', createdAt: '2026-12-02T00:00:00.000Z' },
  { id: 't3', type: 'income', amount: 1000, accountId: 'acc-1', category: 'Salary', note: '', date: '2026-12-03', createdAt: '2026-12-03T00:00:00.000Z' },
  { id: 't4', type: 'transfer', amount: 200, accountId: 'acc-1', toAccountId: 'acc-2', category: '', note: '', date: '2026-12-04', createdAt: '2026-12-04T00:00:00.000Z' },
  { id: 't5', type: 'expense', amount: 30, accountId: 'acc-1', category: 'Travel', note: '', date: '2026-11-15', createdAt: '2026-11-15T00:00:00.000Z' },
];

test('month helpers shift and format months', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(formatMonthLabel('2026-12'), 'Dec 2026');
  assert.equal(formatMonthLabel('2026-12', true), 'Dec');
});

test('filterTransactionsByMonth and getMonthSummary ignore transfers in totals', () => {
  const dec = filterTransactionsByMonth(TRANSACTIONS, '2026-12');
  assert.deepEqual(dec.map((t) => t.id), ['t1', 't2', 't3', 't4']);
  assert.deepEqual(getMonthSummary(TRANSACTIONS, '2026-12'), {
    income: 1000,
    expense: 150,
    net: 850,
    count: 4,
  });
});

test('getCategoryTotals returns sorted percentages for selected type', () => {
  assert.deepEqual(getCategoryTotals(TRANSACTIONS, '2026-12', 'expense'), [
    { category: 'Food', amount: 150, count: 2, percent: 100 },
  ]);
  assert.deepEqual(getCategoryTotals(TRANSACTIONS, '2026-12', 'income'), [
    { category: 'Salary', amount: 1000, count: 1, percent: 100 },
  ]);
});

test('getMonthlyTrend returns chronological series ending at endMonth', () => {
  const trend = getMonthlyTrend(TRANSACTIONS, '2026-12', 3);
  assert.deepEqual(trend.map((p) => p.month), ['2026-10', '2026-11', '2026-12']);
  assert.deepEqual(trend[1], { month: '2026-11', label: 'Nov', income: 0, expense: 30 });
  assert.deepEqual(trend[2], { month: '2026-12', label: 'Dec', income: 1000, expense: 150 });
});

test('buildTransactionsCsv escapes fields and maps account names', () => {
  const accounts = [{ id: 'acc-1', name: 'Main, Bank' }, { id: 'acc-2', name: 'Cash' }];
  const csv = buildTransactionsCsv(
    [{ ...TRANSACTIONS[0], note: 'He said "hi"' }],
    accounts
  );
  const lines = csv.split('\n');
  assert.equal(lines[0], 'Date,Type,Amount,Category,Account,To Account,Note');
  assert.equal(lines[1], '2026-12-01,expense,100.00,Food,"Main, Bank",,"He said ""hi"""');
  assert.equal(buildReportFileName('2026-12'), 'pennywise-report-2026-12.csv');
});
