import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldCheck, Delete, LockKeyhole, ArrowLeft } from 'lucide-react-native';
import {
  PinVerificationDialog,
  type PinVerificationStatus,
} from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { PIN_LENGTH, setStoredPin } from '@/security/pin';

type DialogState = {
  status: PinVerificationStatus;
  title: string;
  message: string;
};

export default function PinSetupScreen() {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'create' | 'confirm'>('create');
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [hasError, setHasError] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const activePin = step === 'create' ? pin : confirmPin;

  const completePinSetup = useCallback(() => {
    setDialog(null);
    router.replace('/(tabs)');
  }, [router]);

  useEffect(() => {
    if (dialog?.status !== 'success') return;

    const redirectTimer = setTimeout(completePinSetup, 3000);
    const countdownTimer = setInterval(() => {
      setCountdown((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => {
      clearTimeout(redirectTimer);
      clearInterval(countdownTimer);
    };
  }, [dialog?.status, completePinSetup]);

  const handleNumberPress = (number: string) => {
    if (dialog || activePin.length >= PIN_LENGTH) return;

    setHasError(false);
    const updated = activePin + number;

    if (step === 'create') {
      setPin(updated);

      if (updated.length === PIN_LENGTH) {
        setTimeout(() => setStep('confirm'), 200);
      }
    } else {
      setConfirmPin(updated);

      if (updated.length === PIN_LENGTH) {
        setTimeout(() => verifyPin(updated), 200);
      }
    }
  };

  const handleDelete = () => {
    if (dialog) return;

    setHasError(false);
    if (step === 'create') {
      setPin((prev) => prev.slice(0, -1));
    } else {
      setConfirmPin((prev) => prev.slice(0, -1));
    }
  };

  const verifyPin = async (enteredPin: string) => {
    if (enteredPin !== pin) {
      setHasError(true);
      setDialog({
        status: 'error',
        title: "PIN doesn't match",
        message: 'Please enter your PIN again.',
      });
      return;
    }

    try {
      await setStoredPin(pin);

      setCountdown(3);
      setDialog({
        status: 'success',
        title: 'PIN created successfully',
        message: 'Your PennyWise account is now protected.',
      });
    } catch {
      setHasError(true);
      setDialog({
        status: 'error',
        title: "Couldn't save your PIN",
        message: 'Unable to securely save your PIN. Please try again.',
      });
    }
  };

  const handleDismissDialog = () => {
    if (dialog?.status === 'error') {
      setConfirmPin('');
      setHasError(false);
      setCountdown(0);
    }
    setDialog(null);
  };

  const handleDialogAction = () => {
    if (dialog?.status === 'success') {
      completePinSetup();
      return;
    }
    handleDismissDialog();
  };

  const handleBack = () => {
    if (dialog) return;

    if (step === 'confirm') {
      setStep('create');
      setConfirmPin('');
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(auth)/onboarding');
    }
  };

  return (
    <View className="flex-1">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 24,
          paddingTop: 20,
          paddingBottom: 24,
        }}>
        {/* HEADER */}
        <TouchableOpacity
          onPress={handleBack}
          className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200">
          <ArrowLeft size={21} color="#173F35" />
        </TouchableOpacity>

        {/* ICON */}
        <View className="mt-12 items-center">
          <View className="h-20 w-20 items-center justify-center rounded-[28px] bg-[#E5F0E8]">
            <LockKeyhole size={36} color="#173F35" />
          </View>

          <Text className="mt-7 text-center text-3xl font-extrabold text-[#173F35]">
            {step === 'create' ? 'Create your PIN' : 'Confirm your PIN'}
          </Text>

          <Text className="mt-3 px-5 text-center text-base leading-6 text-gray-500">
            {step === 'create'
              ? 'Create a secure 4-digit PIN to protect your financial information.'
              : 'Enter your PIN once again to make sure everything is correct.'}
          </Text>
        </View>

        {/* PIN INDICATORS */}
        <View className="mt-12 flex-row justify-center gap-6">
          {Array.from({ length: PIN_LENGTH }).map((_, index) => (
            <View
              key={index}
              className={`h-4 w-4 rounded-full border-2 ${
                index < activePin.length
                  ? hasError
                    ? 'border-[#C0392B] bg-[#C0392B]'
                    : 'border-[#173F35] bg-[#173F35]'
                  : 'border-[#AAB9AD] bg-transparent'
              }`}
            />
          ))}
        </View>

        {/* SECURITY MESSAGE */}
        <View className="mt-9 flex-row items-center justify-center gap-2">
          <ShieldCheck size={17} color="#71917C" />

          <Text className="text-sm font-medium text-gray-500">
            Your PIN is stored securely on this device
          </Text>
        </View>

        {/* NUMERIC KEYPAD */}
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
        caption={dialog?.status === 'success' ? `Redirecting in ${countdown}s...` : undefined}
        onAction={handleDialogAction}
        onDismiss={handleDismissDialog}
      />
    </View>
  );
}
