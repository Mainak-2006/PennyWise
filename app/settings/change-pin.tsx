import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Delete, KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react-native';

import {
  PinVerificationDialog,
  type PinVerificationStatus,
} from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { PIN_LENGTH, setStoredPin, verifyStoredPin } from '@/security/pin';

type Step = 'current' | 'create' | 'confirm';

type DialogState = {
  status: PinVerificationStatus;
  title: string;
  message: string;
};

const COPY: Record<Step, { title: string; description: string }> = {
  current: {
    title: 'Enter current PIN',
    description: 'Confirm your current 4-digit PIN before setting a new one.',
  },
  create: {
    title: 'Create new PIN',
    description: 'Choose a new 4-digit PIN to protect your financial information.',
  },
  confirm: {
    title: 'Confirm new PIN',
    description: 'Enter your new PIN once again to make sure everything is correct.',
  },
};

export default function ChangePinScreen() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('current');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const activePin = step === 'current' ? currentPin : step === 'create' ? newPin : confirmPin;
  const copy = COPY[step];

  const goBackToSecurity = useCallback(() => {
    setDialog(null);
    router.back();
  }, [router]);

  useEffect(() => {
    if (dialog?.status !== 'success') return;
    const timer = setTimeout(goBackToSecurity, 1200);
    return () => clearTimeout(timer);
  }, [dialog?.status, goBackToSecurity]);

  const setActivePin = (value: string) => {
    if (step === 'current') setCurrentPin(value);
    else if (step === 'create') setNewPin(value);
    else setConfirmPin(value);
  };

  const handleNumberPress = (number: string) => {
    if (dialog || isBusy || activePin.length >= PIN_LENGTH) return;

    setHasError(false);
    const updated = activePin + number;
    setActivePin(updated);

    if (updated.length === PIN_LENGTH) {
      setTimeout(() => {
        void handleComplete(updated);
      }, 200);
    }
  };

  const handleDelete = () => {
    if (dialog || isBusy) return;
    setHasError(false);
    setActivePin(activePin.slice(0, -1));
  };

  const handleComplete = async (enteredPin: string) => {
    if (step === 'current') {
      setIsBusy(true);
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
        setHasError(false);
        setStep('create');
      } catch {
        setHasError(true);
        setDialog({
          status: 'error',
          title: "Couldn't verify PIN",
          message: 'Something went wrong while checking your PIN. Please try again.',
        });
      } finally {
        setIsBusy(false);
      }
      return;
    }

    if (step === 'create') {
      setStep('confirm');
      return;
    }

    if (enteredPin !== newPin) {
      setHasError(true);
      setDialog({
        status: 'error',
        title: "PIN doesn't match",
        message: 'Your new PIN entries did not match. Please try again.',
      });
      return;
    }

    setIsBusy(true);
    try {
      await setStoredPin(newPin);
      setDialog({
        status: 'success',
        title: 'PIN updated',
        message: 'Your new PIN has been saved securely on this device.',
      });
    } catch {
      setHasError(true);
      setDialog({
        status: 'error',
        title: "Couldn't save PIN",
        message: 'Unable to securely save your new PIN. Please try again.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleDismissDialog = () => {
    if (dialog?.status === 'error') {
      if (step === 'current') setCurrentPin('');
      if (step === 'confirm') setConfirmPin('');
      if (step === 'create' && hasError) setNewPin('');
      setHasError(false);
    }
    setDialog(null);
  };

  const handleDialogAction = () => {
    if (dialog?.status === 'success') {
      goBackToSecurity();
      return;
    }
    handleDismissDialog();
  };

  const handleBack = () => {
    if (dialog || isBusy) return;

    if (step === 'confirm') {
      setConfirmPin('');
      setHasError(false);
      setStep('create');
      return;
    }
    if (step === 'create') {
      setNewPin('');
      setHasError(false);
      setStep('current');
      return;
    }
    router.back();
  };

  const Icon = step === 'current' ? KeyRound : LockKeyhole;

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
        <TouchableOpacity
          onPress={handleBack}
          className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200">
          <ArrowLeft size={21} color="#173F35" />
        </TouchableOpacity>

        <View className="mt-12 items-center">
          <View className="h-20 w-20 items-center justify-center rounded-[28px] bg-[#E5F0E8]">
            <Icon size={36} color="#173F35" />
          </View>

          <Text className="mt-7 text-center text-3xl font-extrabold text-[#173F35]">
            {copy.title}
          </Text>
          <Text className="mt-3 px-5 text-center text-base leading-6 text-gray-500">
            {copy.description}
          </Text>
        </View>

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

        <View className="mt-9 flex-row items-center justify-center gap-2">
          <ShieldCheck size={17} color="#71917C" />
          <Text className="text-sm font-medium text-gray-500">
            Your PIN is stored securely on this device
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
        onAction={handleDialogAction}
        onDismiss={handleDismissDialog}
      />
    </View>
  );
}
