import { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Wallet,
  TrendingUp,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from 'lucide-react-native';

const slides = [
  {
    title: 'Take control of\nyour money.',
    description:
      'Track your income, expenses and savings in one simple place. Make every rupee count.',
    icon: Wallet,
    label: 'SMART MONEY MANAGEMENT',
  },
  {
    title: 'Understand your\nspending habits.',
    description:
      'Get meaningful insights into where your money goes and build better financial habits.',
    icon: TrendingUp,
    label: 'FINANCIAL INSIGHTS',
  },
  {
    title: 'Your money.\nYour privacy.',
    description:
      'Your financial data stays on your device. Enjoy a private, offline-first experience.',
    icon: ShieldCheck,
    label: '100% OFFLINE & PRIVATE',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);

  const currentSlide = slides[currentIndex];
  const Icon = currentSlide.icon;

  const isLastSlide = currentIndex === slides.length - 1;

  const handleNext = () => {
    if (isLastSlide) {
      router.push('/(auth)/pin-setup');
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: 24,
      }}>
      {/* HEADER */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <View className="h-10 w-10 items-center justify-center rounded-2xl bg-[#173F35]">
            <Wallet size={21} color="#FFFFFF" />
          </View>

          <Text className="text-xl font-extrabold text-[#173F35]">PennyWise</Text>
        </View>

        <TouchableOpacity onPress={() => router.push('/(auth)/pin-setup')}>
          <Text className="font-semibold text-gray-500">Skip</Text>
        </TouchableOpacity>
      </View>

      {/* HERO ILLUSTRATION */}
      <View className="flex-1 items-center justify-center">
        <View className="h-64 w-64 items-center justify-center rounded-[60px] bg-[#E5F0E8]">
          <View className="h-40 w-40 items-center justify-center rounded-[45px] bg-[#173F35]">
            <Icon size={76} color="#FFFFFF" strokeWidth={1.5} />
          </View>

          <View className="absolute right-5 top-7 h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
            <Sparkles size={23} color="#D49A3A" />
          </View>

          <View className="absolute bottom-6 left-5 h-11 w-11 items-center justify-center rounded-2xl bg-[#D9E8C9]">
            <TrendingUp size={22} color="#173F35" />
          </View>
        </View>
      </View>

      {/* CONTENT */}
      <View className="pb-7">
        <Text className="mb-3 text-xs font-bold tracking-[2px] text-[#71917C]">
          {currentSlide.label}
        </Text>

        <Text className="text-[36px] font-extrabold leading-[43px] text-[#173F35]">
          {currentSlide.title}
        </Text>

        <Text className="mt-4 text-base leading-7 text-gray-500">{currentSlide.description}</Text>

        {/* PAGINATION */}
        <View className="mt-8 flex-row items-center gap-2">
          {slides.map((_, index) => (
            <View
              key={index}
              className={`h-2 rounded-full ${
                currentIndex === index ? 'w-9 bg-[#173F35]' : 'w-2 bg-[#D5DED7]'
              }`}
            />
          ))}
        </View>

        {/* BUTTONS */}
        <View className="mt-8 flex-row items-center gap-3">
          {currentIndex > 0 && (
            <TouchableOpacity
              onPress={() => setCurrentIndex((prev) => prev - 1)}
              className="h-14 w-14 items-center justify-center rounded-2xl border border-gray-200">
              <ArrowLeft size={21} color="#173F35" />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={handleNext}
            className="h-14 flex-1 flex-row items-center justify-center gap-3 rounded-2xl bg-[#173F35]">
            <Text className="text-base font-bold text-white">
              {isLastSlide ? 'Get Started' : 'Continue'}
            </Text>

            <ArrowRight size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}
