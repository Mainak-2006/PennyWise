import { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Delete, LockKeyhole, ShieldCheck } from 'lucide-react-native';

import {
  PinVerificationDialog,
  type PinVerificationStatus,
} from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { PIN_LENGTH, verifyStoredPin } from '@/security/pin';

type DialogState = {
  status: PinVerificationStatus;
  title: string;
  message: string;
};

export default function PinLockScreen() {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const handleNumberPress = (number: string) => {
    if (dialog || isVerifying || pin.length >= PIN_LENGTH) return;

    setHasError(false);
    const updated = pin + number;
    setPin(updated);

    if (updated.length === PIN_LENGTH) {
      setTimeout(() => {
        void verifyPin(updated);
      }, 200);
    }
  };

  const handleDelete = () => {
    if (dialog || isVerifying) return;
    setHasError(false);
    setPin((prev) => prev.slice(0, -1));
  };

  const verifyPin = async (enteredPin: string) => {
    setIsVerifying(true);

    try {
      const isMatch = await verifyStoredPin(enteredPin);

      if (isMatch) {
        setPin('');
        router.replace('/(tabs)');
        return;
      }

      setHasError(true);
      setDialog({
        status: 'error',
        title: 'Incorrect PIN',
        message: "That PIN doesn't match the one on this device. Please try again.",
      });
    } catch {
      setHasError(true);
      setDialog({
        status: 'error',
        title: "Couldn't verify PIN",
        message: 'Something went wrong while checking your PIN. Please try again.',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDismissDialog = () => {
    setPin('');
    setHasError(false);
    setDialog(null);
  };

  return (
    <View className="flex-1">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 24,
          paddingTop: 56,
          paddingBottom: 24,
        }}>
        <View className="mt-12 items-center">
          <View className="h-20 w-20 items-center justify-center rounded-[28px] bg-[#E5F0E8]">
            <LockKeyhole size={36} color="#173F35" />
          </View>

          <Text className="mt-7 text-center text-3xl font-extrabold text-[#173F35]">
            Welcome back
          </Text>

          <Text className="mt-3 px-5 text-center text-base leading-6 text-gray-500">
            Enter your 4-digit PIN to unlock PennyWise.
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
          <Text className="text-sm font-medium text-gray-500">Your PIN stays on this device</Text>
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
              onPress={handleDelete}
              className="h-[68px] w-[68px] items-center justify-center rounded-2xl">
              <Delete size={25} color="#173F35" />
            </TouchableOpacity>
          </View>
        </View>

        <Text className="text-center text-xs text-gray-400">
          PennyWise • Your finances, your control.
        </Text>
      </ScrollView>

      <PinVerificationDialog
        visible={dialog !== null}
        status={dialog?.status ?? 'error'}
        title={dialog?.title ?? ''}
        message={dialog?.message ?? ''}
        onAction={handleDismissDialog}
        onDismiss={handleDismissDialog}
      />
    </View>
  );
}
