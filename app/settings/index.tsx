import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ChevronLeft,
  ChevronRight,
  Database,
  Flag,
  Repeat,
  Shield,
  Target,
} from 'lucide-react-native';

export default function Settings() {
  const router = useRouter();

  return (
    <View className="flex-1 bg-[#F6FAF7]">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 24,
          paddingTop: 56,
          paddingBottom: 24,
        }}>
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => router.back()}
            className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white"
            accessibilityLabel="Go back"
            accessibilityRole="button">
            <ChevronLeft size={22} color="#173F35" />
          </Pressable>
          <Text className="text-2xl font-extrabold text-[#173F35]">Settings</Text>
        </View>

        <View className="mt-8 overflow-hidden rounded-3xl border border-gray-100 bg-white">
          <Pressable
            onPress={() => router.push('/settings/security')}
            className="flex-row items-center justify-between border-b border-gray-100 px-5 py-5"
            accessibilityRole="button"
            accessibilityLabel="Security settings">
            <View className="flex-row items-center gap-4">
              <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F0E8]">
                <Shield size={20} color="#173F35" />
              </View>
              <View>
                <Text className="text-base font-semibold text-[#173F35]">Security</Text>
                <Text className="mt-1 text-sm text-gray-500">Manage your PIN</Text>
              </View>
            </View>
            <ChevronRight size={20} color="#71917C" />
          </Pressable>

          <Pressable
            onPress={() => router.push('/settings/backup')}
            className="flex-row items-center justify-between px-5 py-5"
            accessibilityRole="button"
            accessibilityLabel="Backup and restore">
            <View className="flex-row items-center gap-4">
              <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F0E8]">
                <Database size={20} color="#173F35" />
              </View>
              <View>
                <Text className="text-base font-semibold text-[#173F35]">Backup & restore</Text>
                <Text className="mt-1 text-sm text-gray-500">Export or import your data</Text>
              </View>
            </View>
            <ChevronRight size={20} color="#71917C" />
          </Pressable>
        </View>

        <View className="mt-5 overflow-hidden rounded-3xl border border-gray-100 bg-white">
          <Pressable
            onPress={() => router.push('/budgets')}
            className="flex-row items-center justify-between border-b border-gray-100 px-5 py-5"
            accessibilityRole="button"
            accessibilityLabel="Budgets">
            <View className="flex-row items-center gap-4">
              <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F0E8]">
                <Target size={20} color="#173F35" />
              </View>
              <View>
                <Text className="text-base font-semibold text-[#173F35]">Budgets</Text>
                <Text className="mt-1 text-sm text-gray-500">Manage monthly category limits</Text>
              </View>
            </View>
            <ChevronRight size={20} color="#71917C" />
          </Pressable>

          <Pressable
            onPress={() => router.push('/recurring')}
            className="flex-row items-center justify-between border-b border-gray-100 px-5 py-5"
            accessibilityRole="button"
            accessibilityLabel="Recurring transactions">
            <View className="flex-row items-center gap-4">
              <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F0E8]">
                <Repeat size={20} color="#173F35" />
              </View>
              <View>
                <Text className="text-base font-semibold text-[#173F35]">Recurring</Text>
                <Text className="mt-1 text-sm text-gray-500">Schedule automatic transactions</Text>
              </View>
            </View>
            <ChevronRight size={20} color="#71917C" />
          </Pressable>

          <Pressable
            onPress={() => router.push('/goals')}
            className="flex-row items-center justify-between px-5 py-5"
            accessibilityRole="button"
            accessibilityLabel="Goals">
            <View className="flex-row items-center gap-4">
              <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F0E8]">
                <Flag size={20} color="#173F35" />
              </View>
              <View>
                <Text className="text-base font-semibold text-[#173F35]">Goals</Text>
                <Text className="mt-1 text-sm text-gray-500">Track savings targets</Text>
              </View>
            </View>
            <ChevronRight size={20} color="#71917C" />
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
