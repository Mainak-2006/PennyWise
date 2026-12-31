import { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { Repeat } from 'lucide-react-native';

import { AutoSaveFields } from '@components/ui/AutoSaveFields';
import { DEFAULT_CURRENCY } from '@services/accounts';
import {
  AUTO_SAVE_FREQUENCY_LABELS,
  validateAutoSaveInput,
  type AutoSaveFrequency,
  type AutoSaveInput,
} from '@services/autoSave';
import { type Goal } from '@services/goals';
import { formatAmount, formatDate } from '@services/transactions';

type AutoSaveCardProps = {
  goal: Goal;
  onChange: (input: AutoSaveInput | null) => Promise<void>;
};

export function AutoSaveCard({ goal, onChange }: AutoSaveCardProps) {
  const plan = goal.autoSave;
  const completed = goal.savedAmount >= goal.targetAmount;
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(plan ? String(plan.amount) : '');
  const [frequency, setFrequency] = useState<AutoSaveFrequency>(plan?.frequency ?? 'weekly');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const startEditing = () => {
    setAmount(plan ? String(plan.amount) : '');
    setFrequency(plan?.frequency ?? 'weekly');
    setError('');
    setEditing(true);
  };

  const handleToggle = async (enabled: boolean) => {
    if (isSaving) return;
    setError('');
    if (!enabled) {
      setIsSaving(true);
      try {
        await onChange(null);
      } catch {
        setError('Could not update auto-save. Please try again.');
      } finally {
        setIsSaving(false);
      }
      return;
    }
    if (plan) {
      setIsSaving(true);
      try {
        await onChange({ enabled: true, amount: plan.amount, frequency: plan.frequency });
      } catch {
        setError('Could not update auto-save. Please try again.');
      } finally {
        setIsSaving(false);
      }
      return;
    }
    startEditing();
  };

  const handleSave = async () => {
    if (isSaving) return;
    const validation = validateAutoSaveInput(amount, frequency, goal.targetAmount);
    if (!validation.input) {
      setError(validation.error);
      return;
    }
    setError('');
    setIsSaving(true);
    try {
      await onChange(validation.input);
      setEditing(false);
    } catch {
      setError('Could not save auto-save. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View className="mt-8">
      <View className="flex-row items-center gap-2">
        <Text className="text-xs font-bold uppercase tracking-[1.5px] text-[#71917C]">
          Auto-save
        </Text>
        <Repeat size={13} color="#71917C" />
      </View>

      <View className="mt-4 rounded-[28px] border border-gray-100 bg-white p-5">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-base font-bold text-[#173F35]">
              {plan?.enabled
                ? `${formatAmount(plan.amount)} every ${AUTO_SAVE_FREQUENCY_LABELS[plan.frequency]}`
                : 'Automatic contributions'}
            </Text>
            <Text className="mt-1 text-xs leading-5 text-gray-500">
              {plan?.enabled
                ? 'Runs when you open the app. Manual deposits still work.'
                : 'Set a schedule to add funds without doing it manually.'}
            </Text>
          </View>
          <Switch
            value={plan?.enabled ?? false}
            onValueChange={(value) => void handleToggle(value)}
            disabled={isSaving}
            trackColor={{ false: '#DCE5DF', true: '#71917C' }}
            thumbColor="#FFFFFF"
            accessibilityLabel="Toggle auto-save"
          />
        </View>

        {plan?.enabled && !editing ? (
          <View className="mt-4 rounded-2xl bg-[#F6FAF7] px-4 py-3">
            {completed ? (
              <Text className="text-xs font-medium text-[#4E7B61]">
                Paused — target reached. Auto-save resumes if you withdraw funds.
              </Text>
            ) : (
              <>
                <Text className="text-xs font-medium text-gray-500">
                  Next contribution: {formatDate(plan.nextRunDate)}
                </Text>
                {plan.lastAppliedDate ? (
                  <Text className="mt-1 text-xs text-[#4E7B61]">
                    Last added: {formatDate(plan.lastAppliedDate)}
                  </Text>
                ) : null}
              </>
            )}
            <Pressable
              onPress={startEditing}
              className="mt-3 self-start rounded-xl border border-gray-200 bg-white px-3.5 py-2"
              accessibilityRole="button"
              accessibilityLabel="Edit auto-save plan">
              <Text className="text-xs font-semibold text-[#173F35]">Change plan</Text>
            </Pressable>
          </View>
        ) : null}

        {editing ? (
          <View className="mt-5 border-t border-gray-100 pt-5">
            <AutoSaveFields
              amount={amount}
              onAmountChange={(value) => {
                setAmount(value);
                setError('');
              }}
              frequency={frequency}
              onFrequencyChange={(value) => {
                setFrequency(value);
                setError('');
              }}
              error={error}
            />
            <Text className="mt-3 text-xs text-[#4E7B61]">
              {completed
                ? `Contributions resume when saved funds drop below the target (every ${AUTO_SAVE_FREQUENCY_LABELS[frequency]}).`
                : plan?.enabled
                  ? `Amount changes apply on your next contribution; changing frequency starts the new schedule (every ${AUTO_SAVE_FREQUENCY_LABELS[frequency]}) today.`
                  : `First ${DEFAULT_CURRENCY}${amount || '0'} contribution is added right away, then every ${AUTO_SAVE_FREQUENCY_LABELS[frequency]}.`}
            </Text>
            <View className="mt-4 flex-row gap-2">
              <Pressable
                onPress={() => void handleSave()}
                disabled={isSaving}
                className={`h-11 flex-1 items-center justify-center rounded-2xl bg-[#173F35] ${
                  isSaving ? 'opacity-60' : ''
                }`}
                accessibilityRole="button"
                accessibilityLabel="Save auto-save plan">
                <Text className="text-sm font-bold text-white">
                  {isSaving ? 'Saving...' : plan ? 'Update Plan' : 'Turn On Auto-save'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setEditing(false);
                  setError('');
                }}
                disabled={isSaving}
                className="h-11 items-center justify-center rounded-2xl border border-gray-200 bg-white px-5"
                accessibilityRole="button"
                accessibilityLabel="Cancel auto-save editing">
                <Text className="text-sm font-bold text-[#173F35]">Cancel</Text>
              </Pressable>
            </View>
          </View>
        ) : error ? (
          <Text className="mt-3 text-xs text-[#C0392B]">{error}</Text>
        ) : null}
      </View>
    </View>
  );
}
