import assert from 'node:assert/strict';
import test from 'node:test';

import {
  applyDueAutoContributions,
  buildAutoSaveConfig,
  isValidAutoSaveConfig,
  mergeAutoSaveConfig,
  nextAutoSaveDate,
  validateAutoSaveInput,
} from '../src/modules/dashboard/services/autoSave.ts';

function makeGoal(overrides = {}) {
  return {
    id: 'goal-1',
    targetAmount: 1000,
    savedAmount: 0,
    autoSave: buildAutoSaveConfig(
      { enabled: true, amount: 100, frequency: 'weekly' },
      '2026-01-01'
    ),
    ...overrides,
  };
}

test('nextAutoSaveDate advances daily, weekly, and clamped monthly dates', () => {
  assert.equal(nextAutoSaveDate('2026-01-01', 'daily'), '2026-01-02');
  assert.equal(nextAutoSaveDate('2026-01-01', 'weekly'), '2026-01-08');
  assert.equal(nextAutoSaveDate('2026-01-31', 'monthly', 31), '2026-02-28');
  assert.equal(nextAutoSaveDate('2026-02-28', 'monthly', 31), '2026-03-31');
  assert.equal(nextAutoSaveDate('2026-12-15', 'monthly', 15), '2027-01-15');
});

test('applies due contributions once and advances nextRunDate', () => {
  const [goal] = applyDueAutoContributions([makeGoal()], '2026-01-08').goals;
  assert.equal(goal.savedAmount, 200);
  assert.equal(goal.autoSave.nextRunDate, '2026-01-15');
  assert.equal(goal.autoSave.lastAppliedDate, '2026-01-08');
});

test('is idempotent for the same date', () => {
  const first = applyDueAutoContributions([makeGoal()], '2026-01-08');
  const second = applyDueAutoContributions(first.goals, '2026-01-08');
  assert.equal(second.count, 0);
  assert.equal(second.goals[0].savedAmount, 200);
});

test('caps contribution at remaining target and skips completed goals', () => {
  const goal = makeGoal({ targetAmount: 250, savedAmount: 200 });
  const result = applyDueAutoContributions([goal], '2026-01-08');
  assert.equal(result.total, 50);
  assert.equal(result.goals[0].savedAmount, 250);
  assert.equal(result.goals[0].autoSave.nextRunDate, '2026-01-15');

  const after = applyDueAutoContributions(result.goals, '2026-02-01');
  assert.equal(after.count, 0);
  assert.equal(after.goals[0].savedAmount, 250);
});

test('bounds catch-up and fast-forwards after long inactivity', () => {
  const result = applyDueAutoContributions([makeGoal()], '2026-06-01');
  assert.equal(result.count, 5);
  assert.equal(result.total, 500);
  assert.equal(result.goals[0].autoSave.lastAppliedDate, '2026-01-29');
  assert.equal(result.goals[0].autoSave.nextRunDate, '2026-06-04');
});

test('ignores disabled plans and malformed configs', () => {
  const disabled = makeGoal({
    autoSave: { ...makeGoal().autoSave, enabled: false },
  });
  assert.equal(applyDueAutoContributions([disabled], '2026-03-01').count, 0);
  assert.equal(applyDueAutoContributions([makeGoal({ autoSave: null })], '2026-03-01').count, 0);
  assert.equal(isValidAutoSaveConfig({ enabled: true, amount: -5 }), false);
});

test('merging preserves schedule on amount edits and re-anchors on frequency change', () => {
  const initial = buildAutoSaveConfig(
    { enabled: true, amount: 100, frequency: 'weekly' },
    '2026-01-01'
  );
  const updatedAmount = applyDueAutoContributions(
    [{ autoSave: initial, targetAmount: 1000, savedAmount: 0 }],
    '2026-01-08'
  ).goals[0].autoSave;
  const merged = mergeAutoSaveConfig(
    updatedAmount,
    { enabled: true, amount: 150, frequency: 'weekly' },
    '2026-01-08'
  );
  assert.equal(merged.amount, 150);
  assert.equal(merged.nextRunDate, '2026-01-15');

  const monthly = mergeAutoSaveConfig(
    updatedAmount,
    { enabled: true, amount: 150, frequency: 'monthly' },
    '2026-01-08'
  );
  assert.equal(monthly.frequency, 'monthly');
  assert.equal(monthly.nextRunDate, '2026-01-08');
});

test('validates auto-save amount against target', () => {
  assert.equal(validateAutoSaveInput('100', 'weekly', 500).input.enabled, true);
  assert.equal(validateAutoSaveInput('600', 'weekly', 500).input, null);
  assert.equal(validateAutoSaveInput('0', 'weekly', 500).input, null);
});
