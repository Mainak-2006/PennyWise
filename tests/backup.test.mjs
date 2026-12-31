import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ACCOUNTS_STORAGE_KEY,
  APP_DATA_KEYS,
  BUDGETS_STORAGE_KEY,
  GOALS_STORAGE_KEY,
  LAST_BACKUP_AT_KEY,
  TRANSACTIONS_STORAGE_KEY,
  buildBackupFileName,
  buildBackupPayload,
  getBackupCounts,
  parseBackupPayload,
  validateBackupPayload,
} from '../src/modules/dashboard/services/backup.ts';
import { RECURRING_STORAGE_KEY } from '../src/modules/dashboard/services/recurring.ts';

function makeData(overrides = {}) {
  return {
    [ACCOUNTS_STORAGE_KEY]: [
      {
        id: 'acc-1',
        name: 'Cash',
        type: 'cash',
        balance: 500,
        currency: '₹',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    [TRANSACTIONS_STORAGE_KEY]: [
      {
        id: 'tx-1',
        type: 'expense',
        amount: 100,
        accountId: 'acc-1',
        category: 'Food',
        note: 'Lunch',
        date: '2026-01-02',
        createdAt: '2026-01-02T00:00:00.000Z',
      },
    ],
    [BUDGETS_STORAGE_KEY]: [
      {
        id: 'bud-1',
        category: 'Food',
        limit: 1000,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    [GOALS_STORAGE_KEY]: [
      {
        id: 'goal-1',
        name: 'Trip',
        targetAmount: 5000,
        savedAmount: 500,
        targetDate: '',
        note: '',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    [RECURRING_STORAGE_KEY]: [
      {
        id: 'rec-1',
        type: 'expense',
        amount: 50,
        accountId: 'acc-1',
        category: 'Bills',
        note: 'Internet',
        frequency: 'monthly',
        anchorDay: 1,
        nextRunDate: '2026-12-01',
        lastAppliedDate: '',
        enabled: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    ...overrides,
  };
}

test('builds a versioned payload and round-trips through validation', () => {
  const payload = buildBackupPayload(makeData(), '2026-12-29T10:00:00.000Z');
  assert.equal(payload.app, 'pennywise');
  assert.equal(payload.schemaVersion, 2);
  assert.equal(payload.exportedAt, '2026-12-29T10:00:00.000Z');

  const result = validateBackupPayload(payload);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.deepEqual(result.counts, {
      accounts: 1,
      transactions: 1,
      budgets: 1,
      goals: 1,
      recurring: 1,
    });
    assert.equal(result.data[TRANSACTIONS_STORAGE_KEY][0].accountId, 'acc-1');
    assert.equal(result.data[RECURRING_STORAGE_KEY][0].id, 'rec-1');
  }
});

test('parseBackupPayload rejects malformed JSON and wrong app/version', () => {
  assert.equal(parseBackupPayload('{nope').ok, false);
  assert.equal(validateBackupPayload({ app: 'other', schemaVersion: 1, data: {} }).ok, false);
  assert.equal(validateBackupPayload({ app: 'pennywise', schemaVersion: 99, data: {} }).ok, false);
});

test('rejects missing sections and invalid entries', () => {
  const base = buildBackupPayload(makeData());
  assert.equal(validateBackupPayload({ ...base, data: {} }).ok, false);

  const badAccount = makeData({
    [ACCOUNTS_STORAGE_KEY]: [
      {
        id: 'a',
        name: 'Cash',
        type: 'spaceship',
        balance: 0,
        currency: '₹',
        createdAt: '',
        updatedAt: '',
      },
    ],
  });
  assert.equal(validateBackupPayload(buildBackupPayload(badAccount)).ok, false);

  const badBudget = makeData({
    [BUDGETS_STORAGE_KEY]: [{ id: 'b', category: 'Food', limit: 0, createdAt: '', updatedAt: '' }],
  });
  assert.equal(validateBackupPayload(buildBackupPayload(badBudget)).ok, false);
});

test('rejects orphaned transaction references and invalid transfers', () => {
  const orphan = makeData({
    [TRANSACTIONS_STORAGE_KEY]: [
      {
        id: 'tx-1',
        type: 'expense',
        amount: 10,
        accountId: 'missing',
        category: 'Food',
        note: '',
        date: '2026-01-02',
        createdAt: '2026-01-02T00:00:00.000Z',
      },
    ],
  });
  const orphanResult = validateBackupPayload(buildBackupPayload(orphan));
  assert.equal(orphanResult.ok, false);

  const badTransfer = makeData({
    [ACCOUNTS_STORAGE_KEY]: [
      {
        id: 'acc-1',
        name: 'Cash',
        type: 'cash',
        balance: 0,
        currency: '₹',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'acc-2',
        name: 'Bank',
        type: 'bank',
        balance: 0,
        currency: '₹',
        createdAt: '',
        updatedAt: '',
      },
    ],
    [TRANSACTIONS_STORAGE_KEY]: [
      {
        id: 'tx-2',
        type: 'transfer',
        amount: 10,
        accountId: 'acc-1',
        toAccountId: 'acc-1',
        category: '',
        note: '',
        date: '2026-01-02',
        createdAt: '2026-01-02T00:00:00.000Z',
      },
    ],
  });
  assert.equal(validateBackupPayload(buildBackupPayload(badTransfer)).ok, false);
});

test('drops malformed goal autoSave but keeps valid goals', () => {
  const data = makeData({
    [GOALS_STORAGE_KEY]: [
      {
        id: 'goal-1',
        name: 'Trip',
        targetAmount: 100,
        savedAmount: 0,
        targetDate: '',
        note: '',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        autoSave: { enabled: true, amount: -5 },
      },
    ],
  });
  const result = validateBackupPayload(buildBackupPayload(data));
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data[GOALS_STORAGE_KEY][0].autoSave, undefined);
  }
});

test('backup payload never includes the PIN key and counts are accurate', () => {
  const payload = buildBackupPayload(makeData());
  assert.equal(Object.hasOwn(payload.data, 'pennywise_pin'), false);
  assert.deepEqual(getBackupCounts(payload.data), {
    accounts: 1,
    transactions: 1,
    budgets: 1,
    goals: 1,
    recurring: 1,
  });
  assert.equal(buildBackupFileName('2026-12-29T10:00:00.000Z'), 'pennywise-backup-2026-12-29.json');
});

test('APP_DATA_KEYS covers local data keys without including the SecureStore PIN', () => {
  assert.deepEqual(
    [...APP_DATA_KEYS],
    [
      ACCOUNTS_STORAGE_KEY,
      TRANSACTIONS_STORAGE_KEY,
      BUDGETS_STORAGE_KEY,
      GOALS_STORAGE_KEY,
      RECURRING_STORAGE_KEY,
      LAST_BACKUP_AT_KEY,
    ]
  );
  assert.equal(APP_DATA_KEYS.includes('pennywise_pin'), false);
});

test('accepts legacy v1 backups with no recurring section', () => {
  const payload = buildBackupPayload(makeData());
  const legacy = {
    ...payload,
    schemaVersion: 1,
    data: Object.fromEntries(
      Object.entries(payload.data).filter(([key]) => key !== RECURRING_STORAGE_KEY)
    ),
  };
  const result = validateBackupPayload(legacy);
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.data[RECURRING_STORAGE_KEY], []);
});

test('rejects invalid or orphaned recurring rules', () => {
  const badRule = makeData({
    [RECURRING_STORAGE_KEY]: [{ ...makeData()[RECURRING_STORAGE_KEY][0], amount: -10 }],
  });
  assert.equal(validateBackupPayload(buildBackupPayload(badRule)).ok, false);

  const orphanRule = makeData({
    [RECURRING_STORAGE_KEY]: [{ ...makeData()[RECURRING_STORAGE_KEY][0], accountId: 'missing' }],
  });
  assert.equal(validateBackupPayload(buildBackupPayload(orphanRule)).ok, false);
});
