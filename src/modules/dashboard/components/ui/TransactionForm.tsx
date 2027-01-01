import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, ShieldCheck } from 'lucide-react-native';

import { PinVerificationDialog } from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { KeyBoardViewProvider } from '@components/ui/KeyBoardViewProvider';
import { useAccounts } from '@components/ui/AccountsProvider';
import { DatePicker } from '@components/ui/DatePicker';
import {
  CATEGORIES,
  DEFAULT_CURRENCY,
  TRANSACTION_TYPES,
  isValidISODate,
  todayISODate,
  type NewTransaction,
  type Transaction,
  type TransactionType,
} from '@services/transactions';

type TransactionFormProps = {
  title: string;
  description: string;
  submitLabel: string;
  initial?: Transaction;
  initialType?: TransactionType;
  initialAccountId?: string;
  onSubmit: (values: NewTransaction) => Promise<void>;
  onCancel: () => void;
};

export function TransactionForm({
  title,
  description,
  submitLabel,
  initial,
  initialType,
  initialAccountId,
  onSubmit,
  onCancel,
}: TransactionFormProps) {
  const router = useRouter();
  const { accounts } = useAccounts();
  const defaultType = initial?.type ?? initialType ?? 'expense';
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [accountId, setAccountId] = useState(initial?.accountId ?? initialAccountId ?? '');
  const [toAccountId, setToAccountId] = useState(initial?.toAccountId ?? '');
  const [category, setCategory] = useState(
    initial?.category || CATEGORIES[defaultType === 'transfer' ? 'expense' : defaultType][0]
  );
  const [note, setNote] = useState(initial?.note ?? '');
  const [date, setDate] = useState(initial?.date ?? todayISODate());
  const [error, setError] = useState('');
  const [showSaveError, setShowSaveError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const categories = type === 'transfer' ? [] : CATEGORIES[type];

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setError('');
    if (nextType !== 'transfer' && !CATEGORIES[nextType].includes(category)) {
      setCategory(CATEGORIES[nextType][0]);
    }
    if (nextType !== 'transfer') setToAccountId('');
  };

  const validate = (): NewTransaction | null => {
    const cleanedAmount = amount.trim().replace(/,/g, '');
    const parsedAmount = Number(cleanedAmount);
    if (!cleanedAmount || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Enter an amount greater than zero.');
      return null;
    }

    if (!accountId) {
      setError('Select an account.');
      return null;
    }

    if (type === 'transfer' && (!toAccountId || toAccountId === accountId)) {
      setError('Select a different destination account.');
      return null;
    }

    if (!isValidISODate(date)) {
      setError('Choose a valid date.');
      return null;
    }

    setError('');
    return {
      type,
      amount: parsedAmount,
      accountId,
      toAccountId: type === 'transfer' ? toAccountId : undefined,
      category: type === 'transfer' ? '' : category,
      note: note.trim(),
      date,
    };
  };

  const handleSubmit = async () => {
    if (isSaving) return;
    const values = validate();
    if (!values) return;

    setIsSaving(true);
    try {
      await onSubmit(values);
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
          onPress={onCancel}
          className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white"
          accessibilityLabel="Go back"
          accessibilityRole="button">
          <ArrowLeft size={21} color="#173F35" />
        </Pressable>

        <View className="mt-10">
          <Text className="text-3xl font-extrabold text-[#173F35]">{title}</Text>
          <Text className="mt-3 text-base leading-6 text-gray-500">{description}</Text>
        </View>

        {accounts.length === 0 ? (
          <View className="mt-8 items-center rounded-[28px] border border-gray-100 bg-white px-6 py-10">
            <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
              <ShieldCheck size={28} color="#173F35" />
            </View>
            <Text className="mt-5 text-lg font-bold text-[#173F35]">Add an account first</Text>
            <Text className="mt-2 text-center text-sm leading-6 text-gray-500">
              Transactions need an account to track balances.
            </Text>
            <Pressable
              onPress={() => router.push('/accounts/add')}
              className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#173F35]"
              accessibilityRole="button"
              accessibilityLabel="Add an account">
              <Text className="text-base font-semibold text-white">Add Account</Text>
            </Pressable>
          </View>
        ) : (
          <View className="mt-8">
            {/* TYPE */}
            <Text className="mb-3 text-sm font-semibold text-[#173F35]">Type</Text>
            <View className="flex-row gap-2">
              {TRANSACTION_TYPES.map((option) => {
                const selected = option.value === type;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => handleTypeChange(option.value)}
                    className={`flex-1 items-center rounded-2xl border py-3 ${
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

            {/* AMOUNT */}
            <Text className="mb-2 mt-7 text-sm font-semibold text-[#173F35]">Amount</Text>
            <View className="h-16 flex-row items-center rounded-2xl border border-gray-200 bg-white px-4">
              <Text className="mr-2 text-2xl font-bold text-[#71917C]">{DEFAULT_CURRENCY}</Text>
              <TextInput
                value={amount}
                onChangeText={(text) => {
                  setAmount(text);
                  setError('');
                }}
                placeholder="0.00"
                placeholderTextColor="#9AA8A0"
                keyboardType="decimal-pad"
                className="flex-1 text-2xl font-bold text-[#173F35]"
              />
            </View>

            {/* ACCOUNT */}
            <Text className="mb-3 mt-7 text-sm font-semibold text-[#173F35]">
              {type === 'transfer' ? 'From account' : 'Account'}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {accounts.map((account) => {
                const selected = accountId === account.id;
                return (
                  <Pressable
                    key={account.id}
                    onPress={() => {
                      setAccountId(account.id);
                      setError('');
                    }}
                    className={`rounded-2xl border px-4 py-3 ${
                      selected ? 'border-[#173F35] bg-[#173F35]' : 'border-gray-200 bg-white'
                    }`}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={account.name}>
                    <Text
                      className={`text-sm font-semibold ${
                        selected ? 'text-white' : 'text-[#173F35]'
                      }`}>
                      {account.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* TRANSFER DESTINATION */}
            {type === 'transfer' && (
              <>
                <Text className="mb-3 mt-6 text-sm font-semibold text-[#173F35]">To account</Text>
                <View className="flex-row flex-wrap gap-2">
                  {accounts
                    .filter((account) => account.id !== accountId)
                    .map((account) => {
                      const selected = toAccountId === account.id;
                      return (
                        <Pressable
                          key={account.id}
                          onPress={() => {
                            setToAccountId(account.id);
                            setError('');
                          }}
                          className={`rounded-2xl border px-4 py-3 ${
                            selected ? 'border-[#173F35] bg-[#173F35]' : 'border-gray-200 bg-white'
                          }`}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          accessibilityLabel={account.name}>
                          <Text
                            className={`text-sm font-semibold ${
                              selected ? 'text-white' : 'text-[#173F35]'
                            }`}>
                            {account.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                </View>
              </>
            )}

            {/* CATEGORY */}
            {categories.length > 0 && (
              <>
                <Text className="mb-3 mt-7 text-sm font-semibold text-[#173F35]">Category</Text>
                <View className="flex-row flex-wrap gap-2">
                  {categories.map((item) => {
                    const selected = category === item;
                    return (
                      <Pressable
                        key={item}
                        onPress={() => {
                          setCategory(item);
                          setError('');
                        }}
                        className={`rounded-2xl border px-4 py-3 ${
                          selected ? 'border-[#173F35] bg-[#173F35]' : 'border-gray-200 bg-white'
                        }`}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        accessibilityLabel={item}>
                        <Text
                          className={`text-sm font-semibold ${
                            selected ? 'text-white' : 'text-[#173F35]'
                          }`}>
                          {item}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            {/* DATE */}
            <View className="mt-7">
              <DatePicker
                label="Date"
                value={date}
                onChange={(nextDate) => {
                  setDate(nextDate);
                  setError('');
                }}
              />
            </View>

            {/* NOTE */}
            <Text className="mb-2 mt-7 text-sm font-semibold text-[#173F35]">
              Note <Text className="font-normal text-gray-400">(optional)</Text>
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="What was this for?"
              placeholderTextColor="#9AA8A0"
              maxLength={120}
              className="h-14 rounded-2xl border border-gray-200 bg-white px-4 text-base text-[#173F35]"
            />

            {error ? <Text className="mt-4 text-sm text-[#C0392B]">{error}</Text> : null}
          </View>
        )}

        {accounts.length > 0 && (
          <Pressable
            onPress={() => void handleSubmit()}
            disabled={isSaving}
            className={`mt-9 h-14 w-full items-center justify-center rounded-2xl bg-[#173F35] ${
              isSaving ? 'opacity-60' : ''
            }`}
            accessibilityRole="button"
            accessibilityLabel={submitLabel}>
            <Text className="text-base font-bold text-white">
              {isSaving ? 'Saving...' : submitLabel}
            </Text>
          </Pressable>
        )}
      </View>
      <PinVerificationDialog
        visible={showSaveError}
        status="error"
        title="Couldn't save transaction"
        message="Unable to save your transaction on this device. Please try again."
        onAction={() => setShowSaveError(false)}
        onDismiss={() => setShowSaveError(false)}
      />
    </KeyBoardViewProvider>
  );
}
