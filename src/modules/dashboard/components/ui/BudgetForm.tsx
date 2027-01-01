import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { ArrowLeft, ShieldCheck } from 'lucide-react-native';

import { PinVerificationDialog } from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { KeyBoardViewProvider } from '@components/ui/KeyBoardViewProvider';
import { DEFAULT_CURRENCY } from '@services/accounts';
import { type Budget, type NewBudget } from '@services/budgets';

type BudgetFormProps = {
  title: string;
  description: string;
  submitLabel: string;
  availableCategories: readonly string[];
  initial?: Budget;
  onCancel: () => void;
  onSubmit: (values: NewBudget) => Promise<void>;
};

export function BudgetForm({
  title,
  description,
  submitLabel,
  availableCategories,
  initial,
  onCancel,
  onSubmit,
}: BudgetFormProps) {
  const [category, setCategory] = useState(initial?.category ?? availableCategories[0] ?? '');
  const [limit, setLimit] = useState(initial ? String(initial.limit) : '');
  const [error, setError] = useState('');
  const [showSaveError, setShowSaveError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (isSaving) return;
    const cleaned = limit.trim().replace(/,/g, '');
    const parsed = Number(cleaned);
    if (!category) {
      setError('Choose a category.');
      return;
    }
    if (!cleaned || !Number.isFinite(parsed) || parsed <= 0) {
      setError('Enter a monthly limit greater than zero.');
      return;
    }

    setError('');
    setIsSaving(true);
    try {
      await onSubmit({ category, limit: parsed });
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
          <Text className="mb-3 text-sm font-semibold text-[#173F35]">Category</Text>
          <View className="flex-row flex-wrap gap-2">
            {availableCategories.map((option) => {
              const selected = option === category;
              return (
                <Pressable
                  key={option}
                  onPress={() => {
                    setCategory(option);
                    setError('');
                  }}
                  className={`rounded-2xl border px-4 py-3 ${
                    selected ? 'border-[#173F35] bg-[#173F35]' : 'border-gray-200 bg-white'
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={option}>
                  <Text
                    className={`text-sm font-semibold ${
                      selected ? 'text-white' : 'text-[#173F35]'
                    }`}>
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text className="mb-2 mt-7 text-sm font-semibold text-[#173F35]">Monthly limit</Text>
          <View className="h-14 flex-row items-center rounded-2xl border border-gray-200 bg-white px-4">
            <Text className="mr-2 text-xl font-semibold text-[#71917C]">{DEFAULT_CURRENCY}</Text>
            <TextInput
              value={limit}
              onChangeText={(text) => {
                setLimit(text);
                setError('');
              }}
              placeholder="0.00"
              placeholderTextColor="#9AA8A0"
              keyboardType="decimal-pad"
              className="flex-1 text-lg font-semibold text-[#173F35]"
            />
          </View>
          {error ? (
            <Text className="mt-2 text-xs text-[#C0392B]">{error}</Text>
          ) : (
            <Text className="mt-2 text-xs text-gray-400">
              Spending in this category is tracked each month against your limit.
            </Text>
          )}
        </View>

        <View className="mt-9 flex-row items-center justify-center gap-2">
          <ShieldCheck size={16} color="#71917C" />
          <Text className="text-xs font-medium text-gray-500">
            Your budgets stay on this device
          </Text>
        </View>

        <Pressable
          onPress={() => void handleSave()}
          disabled={isSaving || availableCategories.length === 0}
          className={`mt-auto h-14 w-full items-center justify-center rounded-2xl bg-[#173F35] ${
            isSaving || availableCategories.length === 0 ? 'opacity-60' : ''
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
        title="Couldn't save budget"
        message="Unable to save your budget on this device. Please try again."
        onAction={() => setShowSaveError(false)}
        onDismiss={() => setShowSaveError(false)}
      />
    </KeyBoardViewProvider>
  );
}
