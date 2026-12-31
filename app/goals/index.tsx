import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, CalendarDays, ChevronRight, Flag, Plus, Repeat, X } from 'lucide-react-native';

import { ProgressMeter } from '@components/ui/ProgressMeter';
import { useGoals } from '@components/ui/GoalsProvider';
import { AUTO_SAVE_FREQUENCY_LABELS } from '@services/autoSave';
import { formatAmount, formatDate } from '@services/transactions';
import { getGoalProgress } from '@services/goals';

export default function Goals() {
  const router = useRouter();
  const { goals, loading, autoNotice, clearAutoNotice } = useGoals();

  const { totalSaved, totalTarget, overallPercent } = useMemo(() => {
    const saved = goals.reduce((sum, goal) => sum + goal.savedAmount, 0);
    const target = goals.reduce((sum, goal) => sum + goal.targetAmount, 0);
    return {
      totalSaved: saved,
      totalTarget: target,
      overallPercent: target > 0 ? (saved / target) * 100 : 0,
    };
  }, [goals]);

  return (
    <View className="flex-1 bg-[#F6FAF7] px-6 pb-10 pt-14">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => router.back()}
            className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white"
            accessibilityLabel="Go back"
            accessibilityRole="button">
            <ArrowLeft size={21} color="#173F35" />
          </Pressable>
          <Text className="text-3xl font-extrabold text-[#173F35]">Goals</Text>
        </View>
        <Pressable
          className="h-12 w-12 items-center justify-center rounded-full bg-[#173F35]"
          onPress={() => router.push('/goals/add')}
          accessibilityLabel="Add goal"
          accessibilityRole="button">
          <Plus size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 28 }}>
        {autoNotice ? (
          <View className="mb-4 flex-row items-center justify-between rounded-2xl bg-[#E5F0E8] px-4 py-3">
            <View className="flex-1 pr-2">
              <Text className="text-sm font-bold text-[#173F35]">
                Auto-saved {formatAmount(autoNotice.total)}
              </Text>
              <Text className="mt-0.5 text-xs text-[#4E7B61]">
                Applied {autoNotice.count} scheduled{' '}
                {autoNotice.count === 1 ? 'contribution' : 'contributions'}.
              </Text>
            </View>
            <Pressable
              onPress={clearAutoNotice}
              className="h-8 w-8 items-center justify-center rounded-full"
              accessibilityRole="button"
              accessibilityLabel="Dismiss auto-save notice">
              <X size={16} color="#4E7B61" />
            </Pressable>
          </View>
        ) : null}

        <View className="rounded-[28px] bg-[#173F35] p-6">
          <Text className="text-sm font-medium text-[#B7D5C4]">Total saved</Text>
          <Text className="mt-2 text-3xl font-extrabold text-white">
            {formatAmount(totalSaved)}{' '}
            <Text className="text-lg font-medium text-[#B7D5C4]">
              / {formatAmount(totalTarget)}
            </Text>
          </Text>
          <View className="mt-5">
            <ProgressMeter percent={overallPercent} surface="dark" className="h-2.5" />
          </View>
          <Text className="mt-3 text-sm text-[#B7D5C4]">
            {goals.length === 0
              ? 'Create a goal to start saving toward something'
              : `${Math.round(overallPercent)}% of all targets reached`}
          </Text>
        </View>

        {!loading && goals.length === 0 ? (
          <View className="mt-8 items-center rounded-[28px] border border-gray-100 bg-white px-6 py-10">
            <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
              <Flag size={30} color="#173F35" />
            </View>
            <Text className="mt-5 text-lg font-bold text-[#173F35]">No goals yet</Text>
            <Text className="mt-2 text-center text-sm leading-6 text-gray-500">
              Set a target for an emergency fund, a trip, or a big purchase and track your progress.
            </Text>
            <Pressable
              onPress={() => router.push('/goals/add')}
              className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#173F35]"
              accessibilityRole="button"
              accessibilityLabel="Create your first goal">
              <Text className="text-base font-semibold text-white">Create Goal</Text>
            </Pressable>
          </View>
        ) : (
          <View className="mt-8">
            <Text className="mb-4 text-xs font-bold uppercase tracking-[1.5px] text-[#71917C]">
              Your goals
            </Text>
            {goals.map((goal) => {
              const progress = getGoalProgress(goal);
              return (
                <Pressable
                  key={goal.id}
                  onPress={() => router.push({ pathname: '/goals/[id]', params: { id: goal.id } })}
                  className="mb-3 rounded-3xl border border-gray-100 bg-white p-4"
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${goal.name} goal`}>
                  <View className="flex-row items-center justify-between">
                    <Text className="flex-1 text-base font-semibold text-[#173F35]">
                      {goal.name}
                    </Text>
                    <ChevronRight size={18} color="#AAB9AD" />
                  </View>
                  <View className="mt-3 flex-row items-baseline justify-between">
                    <Text className="text-sm font-bold text-[#173F35]">
                      {formatAmount(goal.savedAmount)}
                      <Text className="font-normal text-gray-400">
                        {' '}
                        / {formatAmount(goal.targetAmount)}
                      </Text>
                    </Text>
                    <Text
                      className={`text-xs font-semibold ${
                        progress.completed ? 'text-[#1B7A4B]' : 'text-[#71917C]'
                      }`}>
                      {progress.completed ? 'Completed' : `${Math.round(progress.percent)}%`}
                    </Text>
                  </View>
                  <View className="mt-3">
                    <ProgressMeter
                      percent={progress.percent}
                      tone={progress.completed ? 'success' : 'default'}
                    />
                  </View>
                  {goal.autoSave?.enabled ? (
                    <View className="mt-3 flex-row items-center gap-1.5">
                      <Repeat size={13} color="#1B7A4B" />
                      <Text className="text-xs font-medium text-[#1B7A4B]">
                        Auto-save {formatAmount(goal.autoSave.amount)} /{' '}
                        {AUTO_SAVE_FREQUENCY_LABELS[goal.autoSave.frequency]}
                      </Text>
                    </View>
                  ) : null}
                  {goal.targetDate ? (
                    <View className="mt-3 flex-row items-center gap-1.5">
                      <CalendarDays size={13} color="#71917C" />
                      <Text className="text-xs text-gray-500">
                        Target: {formatDate(goal.targetDate)}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
