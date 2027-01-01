import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ShieldCheck, Wallet } from 'lucide-react-native';

import { PinVerificationDialog } from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { KeyBoardViewProvider } from '@components/ui/KeyBoardViewProvider';
import { useAccounts } from '@components/ui/AccountsProvider';
import {
  ACCOUNT_TYPES,
  DEFAULT_CURRENCY,
  type Account,
  type AccountType,
} from '@services/accounts';

function EditAccountForm({ account }: { account: Account }) {
  const router = useRouter();
  const { updateAccount } = useAccounts();
  const [name, setName] = useState(account.name);
  const [type, setType] = useState<AccountType>(account.type);
  const [balance, setBalance] = useState(String(account.balance));
  const [nameError, setNameError] = useState('');
  const [balanceError, setBalanceError] = useState('');
  const [showSaveError, setShowSaveError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const goToDetails = () => {
    router.replace({ pathname: '/accounts/[id]', params: { id: account.id } });
  };

  const validate = () => {
    const trimmedName = name.trim();
    let valid = true;

    if (!trimmedName) {
      setNameError('Please enter an account name.');
      valid = false;
    } else if (trimmedName.length > 40) {
      setNameError('Keep the name under 40 characters.');
      valid = false;
    } else {
      setNameError('');
    }

    const cleanedBalance = balance.trim().replace(/,/g, '');
    const parsedBalance = cleanedBalance === '' ? 0 : Number(cleanedBalance);
    if (!Number.isFinite(parsedBalance)) {
      setBalanceError('Enter a valid amount.');
      valid = false;
    } else {
      setBalanceError('');
    }

    return { valid, trimmedName, parsedBalance };
  };

  const handleSave = async () => {
    if (isSaving) return;
    const { valid, trimmedName, parsedBalance } = validate();
    if (!valid) return;

    setIsSaving(true);
    try {
      await updateAccount(account.id, {
        name: trimmedName,
        type,
        balance: parsedBalance,
      });
      goToDetails();
    } catch {
      setShowSaveError(true);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KeyBoardViewProvider withScroll style={{ flex: 1, backgroundColor: '#F6FAF7' }}>
      <View className="flex-1 px-6 pb-8 pt-5">
        <Pressable
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white"
          accessibilityLabel="Go back"
          accessibilityRole="button">
          <ArrowLeft size={21} color="#173F35" />
        </Pressable>

        <View className="mt-10">
          <Text className="text-3xl font-extrabold text-[#173F35]">Edit Account</Text>
          <Text className="mt-3 text-base leading-6 text-gray-500">
            Update the details for {account.name}.
          </Text>
        </View>

        <View className="mt-9">
          <Text className="mb-2 text-sm font-semibold text-[#173F35]">Account name</Text>
          <TextInput
            value={name}
            onChangeText={(text) => {
              setName(text);
              setNameError('');
            }}
            placeholder="e.g. Main Bank"
            placeholderTextColor="#9AA8A0"
            maxLength={40}
            className={`h-14 rounded-2xl border bg-white px-4 text-base text-[#173F35] ${
              nameError ? 'border-[#C0392B]' : 'border-gray-200'
            }`}
          />
          {nameError ? <Text className="mt-2 text-xs text-[#C0392B]">{nameError}</Text> : null}

          <Text className="mb-3 mt-7 text-sm font-semibold text-[#173F35]">Account type</Text>
          <View className="flex-row flex-wrap gap-2">
            {ACCOUNT_TYPES.map((option) => {
              const selected = option.value === type;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setType(option.value)}
                  className={`rounded-2xl border px-4 py-3 ${
                    selected ? 'border-[#173F35] bg-[#173F35]' : 'border-gray-200 bg-white'
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={option.label}>
                  <Text
                    className={`text-sm font-semibold ${
                      selected ? 'text-white' : 'text-[#173F35]'
                    }`}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text className="mb-2 mt-7 text-sm font-semibold text-[#173F35]">Balance</Text>
          <View
            className={`h-14 flex-row items-center rounded-2xl border bg-white px-4 ${
              balanceError ? 'border-[#C0392B]' : 'border-gray-200'
            }`}>
            <Text className="mr-2 text-xl font-semibold text-[#71917C]">{DEFAULT_CURRENCY}</Text>
            <TextInput
              value={balance}
              onChangeText={(text) => {
                setBalance(text);
                setBalanceError('');
              }}
              placeholder="0.00"
              placeholderTextColor="#9AA8A0"
              keyboardType="decimal-pad"
              className="flex-1 text-lg font-semibold text-[#173F35]"
            />
          </View>
          {balanceError ? (
            <Text className="mt-2 text-xs text-[#C0392B]">{balanceError}</Text>
          ) : (
            <Text className="mt-2 text-xs text-gray-400">
              Use a negative amount for balances you owe.
            </Text>
          )}
        </View>

        <View className="mt-9 flex-row items-center justify-center gap-2">
          <ShieldCheck size={16} color="#71917C" />
          <Text className="text-xs font-medium text-gray-500">
            Your accounts stay on this device
          </Text>
        </View>

        <Pressable
          onPress={() => void handleSave()}
          disabled={isSaving}
          className={`mt-auto h-14 w-full items-center justify-center rounded-2xl bg-[#173F35] ${
            isSaving ? 'opacity-60' : ''
          }`}
          accessibilityRole="button"
          accessibilityLabel="Save changes">
          <Text className="text-base font-bold text-white">
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Text>
        </Pressable>
      </View>

      <PinVerificationDialog
        visible={showSaveError}
        status="error"
        title="Couldn't save changes"
        message="Unable to update this account on your device. Please try again."
        onAction={() => setShowSaveError(false)}
        onDismiss={() => setShowSaveError(false)}
      />
    </KeyBoardViewProvider>
  );
}

export default function EditAccountScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loading, getAccount } = useAccounts();
  const account = id ? getAccount(id) : undefined;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F6FAF7]">
        <ActivityIndicator size="large" color="#173F35" />
      </View>
    );
  }

  if (!account) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F6FAF7] px-6">
        <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
          <Wallet size={30} color="#173F35" />
        </View>
        <Text className="mt-5 text-xl font-bold text-[#173F35]">Account not found</Text>
        <Text className="mt-2 text-center text-sm text-gray-500">
          This account may have been removed.
        </Text>
        <Pressable
          onPress={() => router.replace('/(tabs)/wallets')}
          className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#173F35]"
          accessibilityRole="button"
          accessibilityLabel="Back to wallets">
          <Text className="text-base font-semibold text-white">Back to Wallets</Text>
        </Pressable>
      </View>
    );
  }

  return <EditAccountForm key={account.id} account={account} />;
}
