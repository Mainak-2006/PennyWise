import { useRouter } from 'expo-router';

import { RecurringForm } from '@components/ui/RecurringForm';
import { useRecurring } from '@components/ui/RecurringProvider';

export default function AddRecurring() {
  const router = useRouter();
  const { addRule } = useRecurring();

  return (
    <RecurringForm
      title="New recurring"
      description="Automatically record an expense, income, or transfer on a schedule."
      submitLabel="Save Rule"
      onCancel={() => router.back()}
      onSubmit={async (values) => {
        await addRule(values);
        router.replace('/recurring');
      }}
    />
  );
}
