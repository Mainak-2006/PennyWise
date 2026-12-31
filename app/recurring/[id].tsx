import { ActivityIndicator, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { RecurringForm } from '@components/ui/RecurringForm';
import { useRecurring } from '@components/ui/RecurringProvider';

export default function EditRecurring() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loading, getRule, updateRule } = useRecurring();
  const rule = id ? getRule(id) : undefined;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F6FAF7]">
        <ActivityIndicator size="large" color="#173F35" />
      </View>
    );
  }

  if (!rule) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F6FAF7] px-6">
        <Text className="text-xl font-bold text-[#173F35]">Rule not found</Text>
        <Text className="mt-2 text-center text-sm text-gray-500">
          This recurring rule may have been removed.
        </Text>
      </View>
    );
  }

  return (
    <RecurringForm
      title="Edit recurring"
      description="Update the amount, schedule, or accounts for this rule."
      submitLabel="Save Changes"
      initial={rule}
      onCancel={() => router.back()}
      onSubmit={async (values) => {
        await updateRule(rule.id, values);
        router.replace('/recurring');
      }}
    />
  );
}
