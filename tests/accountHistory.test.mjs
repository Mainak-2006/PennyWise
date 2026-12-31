import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getAccountActivityTotals,
  getAccountTransactions,
} from '../src/modules/dashboard/services/accountHistory.ts';

const TRANSACTIONS = [
  {
    id: 't1',
    type: 'expense',
    amount: 120,
    accountId: 'acc-1',
    category: 'Food',
    date: '2026-12-03',
  },
  {
    id: 't2',
    type: 'income',
    amount: 2000,
    accountId: 'acc-1',
    category: 'Salary',
    date: '2026-12-01',
  },
  {
    id: 't3',
    type: 'transfer',
    amount: 300,
    accountId: 'acc-1',
    toAccountId: 'acc-2',
    category: '',
    date: '2026-11-20',
  },
  {
    id: 't4',
    type: 'expense',
    amount: 50,
    accountId: 'acc-2',
    category: 'Transport',
    date: '2026-11-21',
  },
  {
    id: 't5',
    type: 'income',
    amount: 75,
    accountId: 'acc-2',
    category: 'Gift',
    date: '2026-11-22',
  },
];

test('getAccountTransactions includes source and transfer-destination matches', () => {
  assert.deepEqual(
    getAccountTransactions(TRANSACTIONS, 'acc-1').map((item) => item.id),
    ['t1', 't2', 't3']
  );
  assert.deepEqual(
    getAccountTransactions(TRANSACTIONS, 'acc-2').map((item) => item.id),
    ['t3', 't4', 't5']
  );
  assert.deepEqual(getAccountTransactions(TRANSACTIONS, 'missing'), []);
});

test('getAccountActivityTotals computes money in/out from account perspective', () => {
  assert.deepEqual(getAccountActivityTotals(TRANSACTIONS, 'acc-1'), {
    moneyIn: 2000,
    moneyOut: 420, // 120 expense + 300 transfer out
  });
  assert.deepEqual(getAccountActivityTotals(TRANSACTIONS, 'acc-2'), {
    moneyIn: 375, // 300 transfer in + 75 income
    moneyOut: 50,
  });
  assert.deepEqual(getAccountActivityTotals(TRANSACTIONS, 'missing'), {
    moneyIn: 0,
    moneyOut: 0,
  });
});
