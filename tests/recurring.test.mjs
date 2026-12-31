import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createRecurringRule,
  getDueRecurringTransactions,
  isValidRecurringRule,
  makeRecurringTransactionId,
  updateRecurringRule,
} from '../src/modules/dashboard/services/recurring.ts';

const ACCOUNT_IDS = new Set(['acc-1', 'acc-2']);

function makeRule(overrides = {}) {
  return {
    id: 'rule-1',
    type: 'expense',
    amount: 50,
    accountId: 'acc-1',
    category: 'Bills',
    note: 'Internet',
    frequency: 'monthly',
    anchorDay: 15,
    nextRunDate: '2026-12-15',
    lastAppliedDate: '',
    enabled: true,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

test('createRecurringRule normalizes fields and sets the initial schedule', () => {
  const rule = createRecurringRule(
    {
      type: 'transfer',
      amount: 200,
      accountId: 'acc-1',
      toAccountId: 'acc-2',
      category: 'Ignored',
      note: '  Monthly move  ',
      frequency: 'monthly',
      enabled: true,
      startDate: '2026-12-31',
    },
    '2026-12-30'
  );
  assert.equal(rule.category, '');
  assert.equal(rule.note, 'Monthly move');
  assert.equal(rule.anchorDay, 31);
  assert.equal(rule.nextRunDate, '2026-12-31');
  assert.equal(isValidRecurringRule(rule), true);
  assert.equal(isValidRecurringRule({ ...rule, amount: 0 }), false);
});

test('getDueRecurringTransactions creates deterministic transactions and advances schedules', () => {
  const rule = makeRule();
  const result = getDueRecurringTransactions([rule], '2026-12-20', {
    validAccountIds: ACCOUNT_IDS,
  });
  assert.equal(result.due.length, 1);
  assert.equal(result.due[0].ruleId, 'rule-1');
  assert.equal(result.due[0].transaction.id, makeRecurringTransactionId('rule-1', '2026-12-15'));
  assert.equal(result.due[0].transaction.date, '2026-12-15');
  assert.equal(result.due[0].transaction.amount, 50);
  assert.equal(result.rules[0].nextRunDate, '2027-01-15');
  assert.equal(result.rules[0].lastAppliedDate, '2026-12-15');
});

test('getDueRecurringTransactions is idempotent for already-created occurrences', () => {
  const rule = makeRule();
  const existingIds = new Set([makeRecurringTransactionId('rule-1', '2026-12-15')]);
  const result = getDueRecurringTransactions([rule], '2026-12-20', {
    existingIds,
    validAccountIds: ACCOUNT_IDS,
  });
  assert.equal(result.due.length, 0);
  assert.equal(result.rules[0].nextRunDate, '2027-01-15');
});

test('catch-up is capped and backlog beyond the cap is skipped', () => {
  const rule = makeRule({ frequency: 'weekly', anchorDay: 1, nextRunDate: '2026-01-05' });
  const result = getDueRecurringTransactions([rule], '2026-12-30', {
    validAccountIds: ACCOUNT_IDS,
  });
  assert.equal(result.due.length, 5);
  assert.equal(result.due[0].dueDate, '2026-01-05');
  assert.equal(result.due[4].dueDate, '2026-02-02');
  assert.ok(result.rules[0].nextRunDate > '2026-12-30');
});

test('disabled rules and rules with missing account references are skipped', () => {
  const disabled = makeRule({ enabled: false });
  const orphan = makeRule({ id: 'rule-2', accountId: 'deleted-account' });
  const badTransfer = makeRule({
    id: 'rule-3',
    type: 'transfer',
    toAccountId: 'missing',
  });
  const result = getDueRecurringTransactions([disabled, orphan, badTransfer], '2026-12-20', {
    validAccountIds: ACCOUNT_IDS,
  });
  assert.equal(result.due.length, 0);
  assert.equal(result.rules[0], disabled);
});

test('updateRecurringRule re-anchors when re-enabled or frequency changes', () => {
  const paused = makeRule({ enabled: false });
  const reenabled = updateRecurringRule(paused, { enabled: true }, '2026-12-30');
  assert.equal(reenabled.nextRunDate, '2026-12-30');
  assert.equal(reenabled.anchorDay, 30);

  const weekly = updateRecurringRule(reenabled, { frequency: 'weekly' }, '2026-12-31');
  assert.equal(weekly.nextRunDate, '2026-12-31');
  assert.equal(weekly.anchorDay, 31);

  const amountOnly = updateRecurringRule(weekly, { amount: 75 }, '2027-01-05');
  assert.equal(amountOnly.nextRunDate, '2026-12-31');
  assert.equal(amountOnly.amount, 75);
});
