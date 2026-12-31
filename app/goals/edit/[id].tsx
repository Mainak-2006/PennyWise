import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Flag } from 'lucide-react-native';

import { GoalForm } from '@components/ui/GoalForm';
import { useGoals } from '@components/ui/GoalsProvider';

export default function EditGoal() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loading, getGoal, updateGoal } = useGoals();
  const goal = id ? getGoal(id) : undefined;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F6FAF7]">
        <ActivityIndicator size="large" color="#173F35" />
      </View>
    );
  }

  if (!goal) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F6FAF7] px-6">
        <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
          <Flag size={30} color="#173F35" />
        </View>
        <Text className="mt-5 text-xl font-bold text-[#173F35]">Goal not found</Text>
        <Text className="mt-2 text-center text-sm text-gray-500">
          This goal may have been removed.
        </Text>
        <Pressable
          onPress={() => router.replace('/goals')}
          className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#173F35]"
          accessibilityRole="button"
          accessibilityLabel="Back to goals">
          <Text className="text-base font-semibold text-white">Back to Goals</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <GoalForm
      key={goal.id}
      title="Edit Goal"
      description={`Update the details for ${goal.name}.`}
      submitLabel="Save Changes"
      initial={goal}
      onCancel={() => router.back()}
      onSubmit={async (values) => {
        await updateGoal(goal.id, values);
        router.replace({ pathname: '/goals/[id]', params: { id: goal.id } });
      }}
    />
  );
}
