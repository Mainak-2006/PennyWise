import { Pressable, Text, TextInput, View } from 'react-native';

import { DEFAULT_CURRENCY } from '@services/accounts';
import { type AutoSaveFrequency } from '@services/autoSave';

const FREQUENCY_CHOICES: { value: AutoSaveFrequency; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

type AutoSaveFieldsProps = {
  amount: string;
  onAmountChange: (value: string) => void;
  frequency: AutoSaveFrequency;
  onFrequencyChange: (value: AutoSaveFrequency) => void;
  error?: string;
};

export function AutoSaveFields({
  amount,
  onAmountChange,
  frequency,
  onFrequencyChange,
  error,
}: AutoSaveFieldsProps) {
  return (
    <View>
      <Text className="mb-2 text-sm font-semibold text-[#173F35]">Amount per contribution</Text>
      <View className="h-14 flex-row items-center rounded-2xl border border-gray-200 bg-[#F6FAF7] px-4">
        <Text className="mr-2 text-xl font-semibold text-[#71917C]">{DEFAULT_CURRENCY}</Text>
        <TextInput
          value={amount}
          onChangeText={onAmountChange}
          placeholder="0.00"
          placeholderTextColor="#9AA8A0"
          keyboardType="decimal-pad"
          className="flex-1 text-lg font-semibold text-[#173F35]"
        />
      </View>

      <Text className="mb-2 mt-5 text-sm font-semibold text-[#173F35]">Frequency</Text>
      <View className="flex-row gap-2">
        {FREQUENCY_CHOICES.map((choice) => {
          const selected = frequency === choice.value;
          return (
            <Pressable
              key={choice.value}
              onPress={() => onFrequencyChange(choice.value)}
              className={`flex-1 items-center rounded-xl border py-2.5 ${
                selected ? 'border-[#173F35] bg-[#173F35]' : 'border-gray-200 bg-white'
              }`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${choice.label} auto-save`}>
              <Text
                className={`text-xs font-semibold ${selected ? 'text-white' : 'text-[#173F35]'}`}>
                {choice.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error ? <Text className="mt-3 text-xs text-[#C0392B]">{error}</Text> : null}
    </View>
  );
}
