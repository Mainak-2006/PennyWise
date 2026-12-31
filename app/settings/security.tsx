import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ChevronLeft, KeyRound, LockKeyhole, ShieldOff, Trash2 } from 'lucide-react-native';

import { hasStoredPin } from '@/security/pin';

export default function Security() {
  const router = useRouter();
  const [pinEnabled, setPinEnabled] = useState<boolean | null>(null);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      void hasStoredPin().then((enabled) => {
        if (mounted) setPinEnabled(enabled);
      });
      return () => {
        mounted = false;
      };
    }, [])
  );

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
          <Text className="text-2xl font-extrabold text-[#173F35]">Security</Text>
        </View>

        <View className="mt-8 rounded-3xl border border-gray-100 bg-white p-5">
          <Text className="text-sm font-semibold uppercase tracking-[1.5px] text-[#71917C]">
            PIN protection
          </Text>
          <Text className="mt-2 text-base leading-6 text-gray-500">
            {pinEnabled === null
              ? 'Checking PIN status...'
              : pinEnabled
                ? 'A PIN is set on this device.'
                : 'No PIN is set on this device.'}
          </Text>
        </View>

        <View className="mt-6 rounded-3xl border border-[#FDE7C7] bg-[#FFF8EE] p-5">
          <Text className="text-sm font-bold text-[#8A5A00]">Security note (MVP)</Text>
          <Text className="mt-2 text-sm leading-6 text-[#7A5A2A]">
            Your PIN is stored securely and gates access inside the app. Financial data is stored
            locally on this device and is not encrypted at rest in this MVP.
          </Text>
        </View>

        <View className="mt-6 gap-3">
          <Pressable
            onPress={() => router.push('/(auth)/pin-setup')}
            disabled={pinEnabled !== false}
            className={`flex-row items-center gap-4 rounded-3xl border px-5 py-5 ${
              pinEnabled === false ? 'border-gray-100 bg-white' : 'border-gray-100 bg-gray-50'
            }`}
            accessibilityRole="button"
            accessibilityLabel="Set up PIN">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F0E8]">
              <LockKeyhole size={20} color={pinEnabled === false ? '#173F35' : '#8FA39A'} />
            </View>
            <View className="flex-1">
              <Text
                className={`text-base font-semibold ${pinEnabled === false ? 'text-[#173F35]' : 'text-gray-400'}`}>
                Set up PIN
              </Text>
              <Text className="mt-1 text-sm text-gray-500">
                Create a 4-digit PIN for this device.
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push('/settings/change-pin')}
            disabled={!pinEnabled}
            className={`flex-row items-center gap-4 rounded-3xl border px-5 py-5 ${
              pinEnabled ? 'border-gray-100 bg-white' : 'border-gray-100 bg-gray-50'
            }`}
            accessibilityRole="button"
            accessibilityLabel="Change PIN">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F0E8]">
              <KeyRound size={20} color={pinEnabled ? '#173F35' : '#8FA39A'} />
            </View>
            <View className="flex-1">
              <Text
                className={`text-base font-semibold ${pinEnabled ? 'text-[#173F35]' : 'text-gray-400'}`}>
                Change PIN
              </Text>
              <Text className="mt-1 text-sm text-gray-500">
                Verify your current PIN, then set a new one.
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push('/settings/remove-pin')}
            disabled={!pinEnabled}
            className={`flex-row items-center gap-4 rounded-3xl border px-5 py-5 ${
              pinEnabled ? 'border-[#F3D6D6] bg-white' : 'border-gray-100 bg-gray-50'
            }`}
            accessibilityRole="button"
            accessibilityLabel="Remove PIN">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#FDECEC]">
              <ShieldOff size={20} color={pinEnabled ? '#C0392B' : '#D3A3A3'} />
            </View>
            <View className="flex-1">
              <Text
                className={`text-base font-semibold ${pinEnabled ? 'text-[#C0392B]' : 'text-gray-400'}`}>
                Remove PIN
              </Text>
              <Text className="mt-1 text-sm text-gray-500">
                Verify your PIN, then remove protection from this device.
              </Text>
            </View>
          </Pressable>
        </View>

        <View className="mt-6">
          <Pressable
            onPress={() => router.push('/settings/reset-data')}
            className="flex-row items-center gap-4 rounded-3xl border border-[#F3D6D6] bg-white px-5 py-5"
            accessibilityRole="button"
            accessibilityLabel="Erase all data">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#FDECEC]">
              <Trash2 size={20} color="#C0392B" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-semibold text-[#C0392B]">Erase all data</Text>
              <Text className="mt-1 text-sm text-gray-500">
                Remove all local data and your PIN to start fresh.
              </Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
