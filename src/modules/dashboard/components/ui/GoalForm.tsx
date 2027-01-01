import { useState } from 'react';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import { ArrowLeft, ShieldCheck } from 'lucide-react-native';

import { PinVerificationDialog } from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { AutoSaveFields } from '@components/ui/AutoSaveFields';
import { KeyBoardViewProvider } from '@components/ui/KeyBoardViewProvider';
import { DatePicker } from '@components/ui/DatePicker';
import { DEFAULT_CURRENCY } from '@services/accounts';
import {
  AUTO_SAVE_FREQUENCY_LABELS,
  validateAutoSaveInput,
  type AutoSaveFrequency,
} from '@services/autoSave';
import { type Goal, type GoalDraft } from '@services/goals';
import { isValidISODate } from '@services/transactions';

type GoalFormProps = {
  title: string;
  description: string;
  submitLabel: string;
  initial?: Goal;
  onCancel: () => void;
  onSubmit: (values: GoalDraft) => Promise<void>;
};

export function GoalForm({
  title,
  description,
  submitLabel,
  initial,
  onCancel,
  onSubmit,
}: GoalFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [targetAmount, setTargetAmount] = useState(initial ? String(initial.targetAmount) : '');
  const [savedAmount, setSavedAmount] = useState(initial ? String(initial.savedAmount) : '0');
  const [targetDate, setTargetDate] = useState(initial?.targetDate ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(initial?.autoSave?.enabled ?? false);
  const [autoSaveAmount, setAutoSaveAmount] = useState(
    initial?.autoSave ? String(initial.autoSave.amount) : ''
  );
  const [autoSaveFrequency, setAutoSaveFrequency] = useState<AutoSaveFrequency>(
    initial?.autoSave?.frequency ?? 'weekly'
  );
  const [error, setError] = useState('');
  const [showSaveError, setShowSaveError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const parseAmount = (value: string): number | null => {
    const cleaned = value.trim().replace(/,/g, '');
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  };

  const handleSave = async () => {
    if (isSaving) return;
    const trimmedName = name.trim();
    const target = parseAmount(targetAmount);
    const saved = parseAmount(savedAmount);

    if (!trimmedName) {
      setError('Please enter a goal name.');
      return;
    }
    if (trimmedName.length > 40) {
      setError('Keep the name under 40 characters.');
      return;
    }
    if (target === null || target <= 0) {
      setError('Enter a target amount greater than zero.');
      return;
    }
    if (saved === null || saved < 0) {
      setError('Enter a valid amount already saved.');
      return;
    }
    if (targetDate.trim() && !isValidISODate(targetDate.trim())) {
      setError('Choose a valid target date.');
      return;
    }

    let autoSave: GoalDraft['autoSave'];
    if (autoSaveEnabled) {
      const validation = validateAutoSaveInput(autoSaveAmount, autoSaveFrequency, target);
      if (!validation.input) {
        setError(validation.error);
        return;
      }
      autoSave = validation.input;
    } else if (initial?.autoSave) {
      autoSave = {
        enabled: false,
        amount: initial.autoSave.amount,
        frequency: initial.autoSave.frequency,
      };
    }

    setError('');
    setIsSaving(true);
    try {
      await onSubmit({
        name: trimmedName,
        targetAmount: target,
        savedAmount: saved,
        targetDate: targetDate.trim(),
        note: note.trim(),
        autoSave,
      });
    } catch {
      setShowSaveError(true);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KeyBoardViewProvider withScroll style={{ flex: 1, backgroundColor: '#F6FAF7' }}>
      <View className="flex-1 px-6 pb-8 pt-5">
        <Pressable
          onPress={onCancel}
          className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white"
          accessibilityLabel="Go back"
          accessibilityRole="button">
          <ArrowLeft size={21} color="#173F35" />
        </Pressable>

        <View className="mt-10">
          <Text className="text-3xl font-extrabold text-[#173F35]">{title}</Text>
          <Text className="mt-3 text-base leading-6 text-gray-500">{description}</Text>
        </View>

        <View className="mt-9">
          <Text className="mb-2 text-sm font-semibold text-[#173F35]">Goal name</Text>
          <TextInput
            value={name}
            onChangeText={(text) => {
              setName(text);
              setError('');
            }}
            placeholder="e.g. Emergency Fund"
            placeholderTextColor="#9AA8A0"
            maxLength={40}
            className="h-14 rounded-2xl border border-gray-200 bg-white px-4 text-base text-[#173F35]"
          />

          <Text className="mb-2 mt-7 text-sm font-semibold text-[#173F35]">Target amount</Text>
          <View className="h-14 flex-row items-center rounded-2xl border border-gray-200 bg-white px-4">
            <Text className="mr-2 text-xl font-semibold text-[#71917C]">{DEFAULT_CURRENCY}</Text>
            <TextInput
              value={targetAmount}
              onChangeText={(text) => {
                setTargetAmount(text);
                setError('');
              }}
              placeholder="0.00"
              placeholderTextColor="#a9a9a9"
              keyboardType="decimal-pad"
              className="flex-1 text-lg font-semibold text-[#173F35]"
            />
          </View>

          <Text className="mb-2 mt-7 text-sm font-semibold text-[#173F35]">Already saved</Text>
          <View className="h-14 flex-row items-center rounded-2xl border border-gray-200 bg-white px-4">
            <Text className="mr-2 text-xl font-semibold text-[#71917C]">{DEFAULT_CURRENCY}</Text>
            <TextInput
              value={savedAmount}
              onChangeText={(text) => {
                setSavedAmount(text);
                setError('');
              }}
              placeholder="0.00"
              placeholderTextColor="#9AA8A0"
              keyboardType="decimal-pad"
              className="flex-1 text-lg font-semibold text-[#173F35]"
            />
          </View>

          <View className="mt-7">
            <DatePicker
              label="Target date (optional)"
              value={targetDate}
              onChange={(nextDate) => {
                setTargetDate(nextDate);
                setError('');
              }}
              placeholder="Choose a target date"
              allowClear
              clearLabel="Clear"
            />
          </View>

          <Text className="mb-2 mt-7 text-sm font-semibold text-[#173F35]">
            Note <Text className="font-normal text-gray-400">(optional)</Text>
          </Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Why is this goal important?"
            placeholderTextColor="#9AA8A0"
            maxLength={120}
            className="h-14 rounded-2xl border border-gray-200 bg-white px-4 text-base text-[#173F35]"
          />

          <View className="mt-7 rounded-3xl border border-gray-100 bg-white p-5">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-sm font-semibold text-[#173F35]">Auto-save</Text>
                <Text className="mt-1 text-xs leading-5 text-gray-500">
                  Add funds on a schedule automatically. Manual deposits stay available.
                </Text>
              </View>
              <Switch
                value={autoSaveEnabled}
                onValueChange={(value) => {
                  setAutoSaveEnabled(value);
                  setError('');
                }}
                trackColor={{ false: '#DCE5DF', true: '#71917C' }}
                thumbColor="#FFFFFF"
                accessibilityLabel="Enable auto-save"
              />
            </View>

            {autoSaveEnabled ? (
              <View className="mt-5">
                <AutoSaveFields
                  amount={autoSaveAmount}
                  onAmountChange={(value) => {
                    setAutoSaveAmount(value);
                    setError('');
                  }}
                  frequency={autoSaveFrequency}
                  onFrequencyChange={(value) => {
                    setAutoSaveFrequency(value);
                    setError('');
                  }}
                />
                <Text className="mt-3 text-xs text-[#4E7B61]">
                  First contribution is added when you save this goal, then every{' '}
                  {AUTO_SAVE_FREQUENCY_LABELS[autoSaveFrequency]}.
                </Text>
              </View>
            ) : null}
          </View>

          {error ? <Text className="mt-4 text-sm text-[#C0392B]">{error}</Text> : null}
        </View>

        <View className="mt-9 flex-row items-center justify-center gap-2">
          <ShieldCheck size={16} color="#71917C" />
          <Text className="text-xs font-medium text-gray-500">Your goals stay on this device</Text>
        </View>

        <Pressable
          onPress={() => void handleSave()}
          disabled={isSaving}
          className={`mt-auto h-14 w-full items-center justify-center rounded-2xl bg-[#173F35] ${
            isSaving ? 'opacity-60' : ''
          }`}
          accessibilityRole="button"
          accessibilityLabel={submitLabel}>
          <Text className="text-base font-bold text-white">
            {isSaving ? 'Saving...' : submitLabel}
          </Text>
        </Pressable>
      </View>

      <PinVerificationDialog
        visible={showSaveError}
        status="error"
        title="Couldn't save goal"
        message="Unable to save your goal on this device. Please try again."
        onAction={() => setShowSaveError(false)}
        onDismiss={() => setShowSaveError(false)}
      />
    </KeyBoardViewProvider>
  );
}
