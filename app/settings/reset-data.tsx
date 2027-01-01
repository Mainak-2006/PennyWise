import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, Delete, ShieldAlert, ShieldCheck, Trash2, X } from 'lucide-react-native';

import {
  PinVerificationDialog,
  type PinVerificationStatus,
} from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { useBackupRestore } from '@components/ui/BackupRestoreProvider';
import {
  clearAppData,
  getBackupCounts,
  readBackupDataFromStorage,
  type BackupCounts,
} from '@services/backup';
import { clearStoredPin, hasStoredPin, PIN_LENGTH, verifyStoredPin } from '@/security/pin';

type DialogState = {
  status: PinVerificationStatus;
  title: string;
  message: string;
};

const EMPTY_COUNTS: BackupCounts = {
  accounts: 0,
  transactions: 0,
  budgets: 0,
  goals: 0,
  recurring: 0,
};

export default function ResetDataScreen() {
  const router = useRouter();
  const { bumpDataEpoch } = useBackupRestore();

  const [stage, setStage] = useState<'review' | 'pin'>('review');
  const [counts, setCounts] = useState<BackupCounts>(EMPTY_COUNTS);
  const [pinEnabled, setPinEnabled] = useState<boolean | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pin, setPin] = useState('');
  const [hasError, setHasError] = useState(false);
  const [isErasing, setIsErasing] = useState(false);
  const [dialog, setDialog] = useState<DialogState | null>(null);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      void Promise.all([readBackupDataFromStorage(), hasStoredPin()]).then(([data, hasPin]) => {
        if (!mounted) return;
        setCounts(getBackupCounts(data));
        setPinEnabled(hasPin);
      });
      return () => {
        mounted = false;
      };
    }, [])
  );

  const handleDismissDialog = () => {
    if (dialog?.status === 'error') {
      setPin('');
      setHasError(false);
    }
    setDialog(null);
  };

  const performReset = async () => {
    if (isErasing) return;
    setIsErasing(true);
    try {
      await clearAppData();
      await clearStoredPin();
      // Go through the root gate so it re-checks the cleared PIN and routes to onboarding.
      router.replace('/');
      bumpDataEpoch();
    } catch {
      setDialog({
        status: 'error',
        title: "Couldn't erase data",
        message: 'Something went wrong while removing your data. Please try again.',
      });
    } finally {
      setIsErasing(false);
    }
  };

  const handleConfirmReset = () => {
    setShowConfirm(false);
    if (pinEnabled) {
      setStage('pin');
      return;
    }
    void performReset();
  };

  const handleNumberPress = (number: string) => {
    if (dialog || isErasing || pin.length >= PIN_LENGTH) return;

    setHasError(false);
    const updated = pin + number;
    setPin(updated);

    if (updated.length === PIN_LENGTH) {
      setTimeout(() => {
        void handleComplete(updated);
      }, 200);
    }
  };

  const handleDeleteDigit = () => {
    if (dialog || isErasing) return;
    setHasError(false);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleComplete = async (enteredPin: string) => {
    try {
      const isMatch = await verifyStoredPin(enteredPin);
      if (!isMatch) {
        setHasError(true);
        setDialog({
          status: 'error',
          title: 'Incorrect PIN',
          message: 'Your current PIN does not match. Please try again.',
        });
        return;
      }
      await performReset();
    } catch {
      setHasError(true);
      setDialog({
        status: 'error',
        title: "Couldn't verify PIN",
        message: 'Something went wrong while checking your PIN. Please try again.',
      });
    }
  };

  const handleBack = () => {
    if (dialog || isErasing || showConfirm) return;
    if (stage === 'pin') {
      setPin('');
      setHasError(false);
      setStage('review');
      return;
    }
    router.back();
  };

  return (
    <View className="flex-1 bg-[#F6FAF7]">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 24,
          paddingTop: 20,
          paddingBottom: 24,
        }}>
        <TouchableOpacity
          onPress={handleBack}
          className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white"
          accessibilityLabel="Go back"
          accessibilityRole="button">
          <ArrowLeft size={21} color="#173F35" />
        </TouchableOpacity>

        {stage === 'review' ? (
          <>
            <View className="mt-10 items-center">
              <View className="h-20 w-20 items-center justify-center rounded-[28px] bg-[#FDECEC]">
                <Trash2 size={36} color="#C0392B" />
              </View>
              <Text className="mt-7 text-center text-3xl font-extrabold text-[#173F35]">
                Erase all data
              </Text>
              <Text className="mt-3 px-3 text-center text-base leading-6 text-gray-500">
                Remove all financial data and your PIN from this device and start fresh.
              </Text>
            </View>

            <View className="mt-10 rounded-3xl border border-[#F3D6D6] bg-white p-5">
              <View className="flex-row items-start gap-3">
                <ShieldAlert size={20} color="#C0392B" />
                <View className="flex-1">
                  <Text className="text-sm font-bold text-[#C0392B]">
                    This can&apos;t be undone
                  </Text>
                  <Text className="mt-1.5 text-sm leading-6 text-gray-600">
                    Export a backup first if you want to keep your data. Erasing removes it
                    permanently from this phone.
                  </Text>
                </View>
              </View>

              <View className="mt-5 rounded-2xl bg-[#F6FAF7] px-4 py-4">
                <Text className="text-xs font-bold uppercase tracking-[1.2px] text-[#71917C]">
                  Will be removed
                </Text>
                <Text className="mt-2 text-sm font-semibold text-[#173F35]">
                  {counts.accounts} accounts • {counts.transactions} transactions
                  {'\n'}
                  {counts.budgets} budgets • {counts.goals} goals
                  {'\n'}
                  {counts.recurring} recurring rules
                  {pinEnabled ? '\n4-digit PIN' : ''}
                </Text>
              </View>
            </View>

            <View className="mt-auto pt-8">
              <Pressable
                onPress={() => setShowConfirm(true)}
                disabled={pinEnabled === null}
                className={`h-14 w-full items-center justify-center rounded-2xl bg-[#C0392B] ${
                  pinEnabled === null ? 'opacity-60' : ''
                }`}
                accessibilityRole="button"
                accessibilityLabel="Continue to erase all data">
                <Text className="text-base font-bold text-white">Erase All Data</Text>
              </Pressable>
              <Pressable
                onPress={() => router.back()}
                className="mt-3 h-12 w-full items-center justify-center rounded-2xl border border-gray-200 bg-white"
                accessibilityRole="button"
                accessibilityLabel="Cancel">
                <Text className="text-base font-semibold text-[#173F35]">Cancel</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <View className="mt-10 items-center">
              <View className="h-20 w-20 items-center justify-center rounded-[28px] bg-[#FDECEC]">
                <ShieldAlert size={36} color="#C0392B" />
              </View>
              <Text className="mt-7 text-center text-3xl font-extrabold text-[#173F35]">
                Verify your PIN
              </Text>
              <Text className="mt-3 px-5 text-center text-base leading-6 text-gray-500">
                Enter your current 4-digit PIN to erase all data on this device.
              </Text>
            </View>

            <View className="mt-12 flex-row justify-center gap-6">
              {Array.from({ length: PIN_LENGTH }).map((_, index) => (
                <View
                  key={index}
                  className={`h-4 w-4 rounded-full border-2 ${
                    index < pin.length
                      ? hasError
                        ? 'border-[#C0392B] bg-[#C0392B]'
                        : 'border-[#173F35] bg-[#173F35]'
                      : 'border-[#AAB9AD] bg-transparent'
                  }`}
                />
              ))}
            </View>

            <View className="mt-9 flex-row items-center justify-center gap-2">
              <ShieldCheck size={17} color="#71917C" />
              <Text className="text-sm font-medium text-gray-500">
                Confirm it&apos;s you before erasing your data
              </Text>
            </View>

            <View className="mb-5 mt-auto px-3">
              {[
                ['1', '2', '3'],
                ['4', '5', '6'],
                ['7', '8', '9'],
              ].map((row, rowIndex) => (
                <View key={rowIndex} className="mb-4 flex-row justify-around">
                  {row.map((number) => (
                    <TouchableOpacity
                      key={number}
                      onPress={() => handleNumberPress(number)}
                      className="h-[68px] w-[68px] items-center justify-center rounded-2xl bg-white"
                      activeOpacity={0.7}>
                      <Text className="text-2xl font-semibold text-[#173F35]">{number}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ))}

              <View className="flex-row items-center justify-around">
                <View className="h-[68px] w-[68px]" />

                <TouchableOpacity
                  onPress={() => handleNumberPress('0')}
                  className="h-[68px] w-[68px] items-center justify-center rounded-2xl bg-white">
                  <Text className="text-2xl font-semibold text-[#173F35]">0</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleDeleteDigit}
                  className="h-[68px] w-[68px] items-center justify-center rounded-2xl">
                  <Delete size={25} color="#173F35" />
                </TouchableOpacity>
              </View>
            </View>

            <Text className="text-center text-xs text-gray-400">
              PennyWise • Your finances, your control.
            </Text>
          </>
        )}
      </ScrollView>

      <Modal
        visible={showConfirm}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!isErasing) setShowConfirm(false);
        }}>
        <View className="flex-1 items-center justify-center bg-black/45 px-6">
          <Pressable
            className="absolute inset-0"
            onPress={() => {
              if (!isErasing) setShowConfirm(false);
            }}
          />
          <View className="w-full max-w-[340px] rounded-[28px] bg-white px-6 pb-6 pt-6">
            <View className="flex-row items-start justify-between">
              <View className="h-14 w-14 items-center justify-center rounded-[20px] bg-[#FDECEC]">
                <Trash2 size={26} color="#C0392B" />
              </View>
              <Pressable
                onPress={() => setShowConfirm(false)}
                hitSlop={12}
                className="h-8 w-8 items-center justify-center rounded-full bg-gray-100"
                accessibilityLabel="Close">
                <X size={16} color="#6B7280" />
              </Pressable>
            </View>

            <Text className="mt-5 text-xl font-extrabold text-[#173F35]">Erase all data?</Text>
            <Text className="mt-2 text-sm leading-6 text-gray-500">
              {pinEnabled
                ? 'You will be asked for your PIN next. After that, all local data and your PIN are permanently removed.'
                : 'All local data will be permanently removed from this device.'}
            </Text>

            <Pressable
              onPress={handleConfirmReset}
              className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#C0392B]"
              accessibilityRole="button"
              accessibilityLabel="Confirm erase all data">
              <Text className="text-base font-semibold text-white">Erase all data</Text>
            </Pressable>
            <Pressable
              onPress={() => setShowConfirm(false)}
              className="mt-3 h-12 w-full items-center justify-center rounded-2xl border border-gray-200 bg-white"
              accessibilityRole="button"
              accessibilityLabel="Cancel erase">
              <Text className="text-base font-semibold text-[#173F35]">Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <PinVerificationDialog
        visible={dialog !== null}
        status="error"
        title={dialog?.title ?? ''}
        message={dialog?.message ?? ''}
        onAction={handleDismissDialog}
        onDismiss={handleDismissDialog}
      />

      {isErasing && !dialog ? (
        <View className="absolute inset-0 items-center justify-center bg-black/30">
          <ActivityIndicator size="large" color="#C0392B" />
        </View>
      ) : null}
    </View>
  );
}
