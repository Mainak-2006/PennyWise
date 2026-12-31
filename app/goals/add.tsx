import { useRouter } from 'expo-router';

import { GoalForm } from '@components/ui/GoalForm';
import { useGoals } from '@components/ui/GoalsProvider';

export default function AddGoal() {
  const router = useRouter();
  const { addGoal } = useGoals();

  return (
    <GoalForm
      title="Add Goal"
      description="Set a savings target and track how far you've come."
      submitLabel="Save Goal"
      onCancel={() => router.back()}
      onSubmit={async (values) => {
        await addGoal(values);
        router.replace('/goals');
      }}
    />
  );
}
