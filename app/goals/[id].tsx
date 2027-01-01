import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Flag,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
} from 'lucide-react-native';

import { PinVerificationDialog } from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { AutoSaveCard } from '@components/ui/AutoSaveCard';
import { ProgressMeter } from '@components/ui/ProgressMeter';
import { useGoals } from '@components/ui/GoalsProvider';
import { DEFAULT_CURRENCY } from '@services/accounts';
import { formatAmount, formatDate } from '@services/transactions';
import { getGoalProgress } from '@services/goals';

const QUICK_AMOUNTS = [100, 500, 1000];

export default function GoalDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getGoal, adjustGoalSavings, deleteGoal, setAutoSave } = useGoals();
  const [amount, setAmount] = useState('');
  const [contributionError, setContributionError] = useState('');
  const [isAdjusting, setIsAdjusting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showActionError, setShowActionError] = useState(false);

  const goal = id ? getGoal(id) : undefined;
  const progress = goal ? getGoalProgress(goal) : undefined;

  const handleAdjust = async (direction: 1 | -1) => {
    if (!goal || isAdjusting) return;
    const cleaned = amount.trim().replace(/,/g, '');
    const parsed = Number(cleaned);
    if (!cleaned || !Number.isFinite(parsed) || parsed <= 0) {
      setContributionError('Enter an amount greater than zero.');
      return;
    }
    if (direction === -1 && parsed > goal.savedAmount) {
      setContributionError('Cannot withdraw more than the amount saved.');
      return;
    }

    setContributionError('');
    setIsAdjusting(true);
    try {
      await adjustGoalSavings(goal.id, parsed * direction);
      setAmount('');
    } catch {
      setShowActionError(true);
    } finally {
      setIsAdjusting(false);
    }
  };

  const confirmDelete = () => {
    if (!goal || isDeleting) return;
    Alert.alert('Delete goal?', `"${goal.name}" will be removed from this device.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void handleDelete();
        },
      },
    ]);
  };

  const handleDelete = async () => {
    if (!goal) return;
    setIsDeleting(true);
    try {
      await deleteGoal(goal.id);
      router.replace('/goals');
    } catch {
      setShowActionError(true);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!goal || !progress) {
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
    <ScrollView className="flex-1 bg-[#F6FAF7]" contentContainerStyle={{ flexGrow: 1 }}>
      <View className="flex-1 px-6 pb-8 pt-5">
        <Pressable
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white"
          accessibilityLabel="Go back"
          accessibilityRole="button">
          <ArrowLeft size={21} color="#173F35" />
        </Pressable>

        <View className="mt-10">
          <Text className="text-3xl font-extrabold text-[#173F35]">{goal.name}</Text>
        </View>

        <View className="mt-8 rounded-[28px] bg-[#173F35] p-6">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium text-[#B7D5C4]">Saved so far</Text>
            {progress.completed && <CheckCircle2 size={20} color="#A7F3D0" />}
          </View>
          <Text className="mt-2 text-4xl font-extrabold text-white">
            {formatAmount(goal.savedAmount)}
          </Text>
          <Text className="mt-2 text-sm text-[#B7D5C4]">
            of {formatAmount(goal.targetAmount)} target
          </Text>
          <View className="mt-6">
            <ProgressMeter
              percent={progress.percent}
              tone={progress.completed ? 'success' : 'default'}
              surface="dark"
              className="h-2.5"
            />
          </View>
          <Text className="mt-3 text-sm text-[#B7D5C4]">
            {Math.round(progress.percent)}% reached •{' '}
            {progress.completed ? 'Target achieved!' : `${formatAmount(progress.remaining)} to go`}
          </Text>
        </View>

        {(goal.targetDate || goal.note) && (
          <View className="mt-6 overflow-hidden rounded-3xl border border-gray-100 bg-white">
            {goal.targetDate && (
              <View className="flex-row items-center justify-between border-b border-gray-100 px-5 py-4">
                <View className="flex-row items-center gap-2">
                  <CalendarDays size={16} color="#71917C" />
                  <Text className="text-sm text-gray-500">Target date</Text>
                </View>
                <Text className="text-sm font-semibold text-[#173F35]">
                  {formatDate(goal.targetDate)}
                </Text>
              </View>
            )}
            {goal.note && (
              <View className="px-5 py-4">
                <Text className="text-sm text-gray-500">Note</Text>
                <Text className="mt-1 text-sm font-medium leading-6 text-[#173F35]">
                  {goal.note}
                </Text>
              </View>
            )}
          </View>
        )}

        <AutoSaveCard goal={goal} onChange={(input) => setAutoSave(goal.id, input)} />

        {/* Contributions */}
        <View className="mt-8">
          <Text className="text-xs font-bold uppercase tracking-[1.5px] text-[#71917C]">
            Update savings
          </Text>
          <View className="mt-4 rounded-[28px] border border-gray-100 bg-white p-5">
            <View className="h-14 flex-row items-center rounded-2xl border border-gray-200 bg-[#F6FAF7] px-4">
              <Text className="mr-2 text-xl font-semibold text-[#71917C]">{DEFAULT_CURRENCY}</Text>
              <TextInput
                value={amount}
                onChangeText={(text) => {
                  setAmount(text);
                  setContributionError('');
                }}
                placeholder="0.00"
                placeholderTextColor="#9AA8A0"
                keyboardType="decimal-pad"
                className="flex-1 text-lg font-semibold text-[#173F35]"
              />
            </View>

            <View className="mt-3 flex-row gap-2">
              {QUICK_AMOUNTS.map((value) => (
                <Pressable
                  key={value}
                  onPress={() => {
                    setAmount(String(value));
                    setContributionError('');
                  }}
                  className="flex-1 items-center rounded-xl border border-gray-200 bg-white py-2.5"
                  accessibilityRole="button"
                  accessibilityLabel={`Use ${DEFAULT_CURRENCY}${value}`}>
                  <Text className="text-xs font-semibold text-[#173F35]">
                    +{DEFAULT_CURRENCY}
                    {value}
                  </Text>
                </Pressable>
              ))}
            </View>

            {contributionError ? (
              <Text className="mt-3 text-xs text-[#C0392B]">{contributionError}</Text>
            ) : null}

            <View className="mt-4 flex-row gap-2">
              <Pressable
                onPress={() => void handleAdjust(1)}
                disabled={isAdjusting}
                className={`h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-[#173F35] ${
                  isAdjusting ? 'opacity-60' : ''
                }`}
                accessibilityRole="button"
                accessibilityLabel="Add funds to goal">
                <Plus size={18} color="#FFFFFF" />
                <Text className="text-sm font-bold text-white">Add Funds</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleAdjust(-1)}
                disabled={isAdjusting}
                className={`h-12 flex-row items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 ${
                  isAdjusting ? 'opacity-60' : ''
                }`}
                accessibilityRole="button"
                accessibilityLabel="Withdraw funds from goal">
                <TrendingDown size={17} color="#173F35" />
                <Text className="text-sm font-bold text-[#173F35]">Withdraw</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <Pressable
          onPress={() => router.push({ pathname: '/goals/edit/[id]', params: { id: goal.id } })}
          className="mt-8 h-14 w-full flex-row items-center justify-center gap-2 rounded-2xl bg-[#173F35]"
          accessibilityRole="button"
          accessibilityLabel="Edit goal">
          <Pencil size={18} color="#FFFFFF" />
          <Text className="text-base font-bold text-white">Edit Goal</Text>
        </Pressable>

        <Pressable
          onPress={confirmDelete}
          disabled={isDeleting}
          className={`mt-3 h-14 w-full flex-row items-center justify-center gap-2 rounded-2xl border border-[#F3D6D6] bg-[#FDECEC] ${
            isDeleting ? 'opacity-60' : ''
          }`}
          accessibilityRole="button"
          accessibilityLabel="Delete goal">
          <Trash2 size={19} color="#C0392B" />
          <Text className="text-base font-bold text-[#C0392B]">
            {isDeleting ? 'Deleting...' : 'Delete Goal'}
          </Text>
        </Pressable>
      </View>

      <PinVerificationDialog
        visible={showActionError}
        status="error"
        title="Couldn't update goal"
        message="Something went wrong on this device. Please try again."
        onAction={() => setShowActionError(false)}
        onDismiss={() => setShowActionError(false)}
      />
    </ScrollView>
  );
}
