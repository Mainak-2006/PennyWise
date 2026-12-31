import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, Plus, Wallet } from 'lucide-react-native';

import { AccountTypeIcon } from '@components/ui/AccountTypeIcon';
import { useAccounts } from '@components/ui/AccountsProvider';
import { useTabBarClearance } from '@components/ui/tabBarInsets';
import { formatAmount, getAccountTypeLabel } from '@services/accounts';

export default function Wallets() {
  const router = useRouter();
  const { accounts, loading } = useAccounts();
  const totalBalance = accounts.reduce((sum, account) => sum + account.balance, 0);
  const tabBarClearance = useTabBarClearance();

  return (
    <View className="flex-1 bg-[#F6FAF7] px-6 pt-14">
      <View className="flex-row items-center justify-between">
        <Text className="text-3xl font-extrabold text-[#173F35]">Wallets</Text>
        <Pressable
          className="h-12 w-12 items-center justify-center rounded-full bg-[#173F35]"
          onPress={() => router.push('/accounts/add')}
          accessibilityLabel="Add account"
          accessibilityRole="button">
          <Plus size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 28, paddingBottom: tabBarClearance }}>
        <View className="rounded-[28px] bg-[#173F35] p-6">
          <Text className="text-sm font-medium text-[#B7D5C4]">Total balance</Text>
          <Text className="mt-2 text-4xl font-extrabold text-white">
            {formatAmount(totalBalance)}
          </Text>
          <Text className="mt-3 text-sm text-[#B7D5C4]">
            {accounts.length === 0
              ? 'No accounts added yet'
              : `${accounts.length} ${accounts.length === 1 ? 'account' : 'accounts'}`}
          </Text>
        </View>

        {!loading && accounts.length === 0 ? (
          <View className="mt-8 items-center rounded-[28px] border border-gray-100 bg-white px-6 py-10">
            <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-[#E5F0E8]">
              <Wallet size={30} color="#173F35" />
            </View>
            <Text className="mt-5 text-lg font-bold text-[#173F35]">No accounts yet</Text>
            <Text className="mt-2 text-center text-sm leading-6 text-gray-500">
              Add your cash, bank, card, or savings accounts to keep track of where your money
              lives.
            </Text>
            <Pressable
              onPress={() => router.push('/accounts/add')}
              className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#173F35]"
              accessibilityRole="button"
              accessibilityLabel="Add your first account">
              <Text className="text-base font-semibold text-white">Add your first account</Text>
            </Pressable>
          </View>
        ) : (
          <View className="mt-8">
            <Text className="mb-4 text-xs font-bold uppercase tracking-[1.5px] text-[#71917C]">
              Your accounts
            </Text>

            {accounts.map((account) => (
              <Pressable
                key={account.id}
                onPress={() =>
                  router.push({ pathname: '/accounts/[id]', params: { id: account.id } })
                }
                className="mb-3 flex-row items-center rounded-3xl border border-gray-100 bg-white px-4 py-4"
                accessibilityRole="button"
                accessibilityLabel={`Open ${account.name}`}>
                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#E5F0E8]">
                  <AccountTypeIcon type={account.type} />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="text-base font-semibold text-[#173F35]">{account.name}</Text>
                  <Text className="mt-1 text-xs font-medium text-gray-500">
                    {getAccountTypeLabel(account.type)}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="text-base font-bold text-[#173F35]">
                    {formatAmount(account.balance, account.currency)}
                  </Text>
                </View>
                <ChevronRight size={18} color="#AAB9AD" className="ml-2" />
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
