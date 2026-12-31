import { useEffect } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import { Tabs } from 'expo-router';
import { Activity, ChartPie, House, Sparkles, Wallet, type LucideIcon } from 'lucide-react-native';
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import {
  FLOATING_TAB_BAR_BOTTOM_OFFSET,
  FLOATING_TAB_BAR_HEIGHT,
} from '@components/ui/tabBarInsets';

const COLORS = {
  bar: '#0A2E25',
  accent: '#34D399',
  accentBright: '#6EE7B7',
  ink: '#053025',
  iconIdle: 'rgba(226, 252, 240, 0.58)',
} as const;

const BAR_SHADOW: ViewStyle = {
  shadowColor: '#021812',
  shadowOffset: { width: 0, height: 14 },
  shadowOpacity: 0.42,
  shadowRadius: 24,
  elevation: 14,
};

const FAB_SHADOW: ViewStyle = {
  shadowColor: '#021812',
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.38,
  shadowRadius: 14,
  elevation: 8,
};

type TabConfig = {
  name: string;
  label: string;
  Icon: LucideIcon;
  featured?: boolean;
};

const TABS: readonly TabConfig[] = [
  { name: 'index', label: 'Home', Icon: House },
  { name: 'wallets', label: 'Wallets', Icon: Wallet },
  { name: 'assistant', label: 'Assistant', Icon: Sparkles, featured: true },
  { name: 'activity', label: 'Activity', Icon: Activity },
  { name: 'insights', label: 'Insights', Icon: ChartPie },
];

type TabButtonProps = {
  focused: boolean;
  label: string;
  Icon: LucideIcon;
  onPress: () => void;
};

type FloatingTabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  descriptors: Record<string, { options?: { title?: string } }>;
  navigateToTab: (routeKey: string) => void;
  insets?: { bottom: number };
};

/** Smoothly eases a 0 -> 1 value whenever a tab gains or loses focus. */
function useFocusProgress(focused: boolean) {
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, {
      duration: 280,
      easing: Easing.out(Easing.cubic),
    });
  }, [focused, progress]);

  return progress;
}

function usePressFeedback() {
  const pressed = useSharedValue(0);

  return {
    pressed,
    onPressIn: () => {
      pressed.value = withSpring(1, { damping: 16, stiffness: 420 });
    },
    onPressOut: () => {
      pressed.value = withSpring(0, { damping: 16, stiffness: 420 });
    },
  };
}

function TabButton({ focused, label, Icon, onPress }: TabButtonProps) {
  const progress = useFocusProgress(focused);
  const { pressed, onPressIn, onPressOut } = usePressFeedback();

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 0.9]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.75, 1.12]) }],
  }));

  const iconContainerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale:
          interpolate(progress.value, [0, 1], [1, 1.08]) *
          interpolate(pressed.value, [0, 1], [1, 0.92]),
      },
    ],
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      ['rgba(236, 253, 245, 0.08)', COLORS.accent]
    ),
  }));

  // Crossfading two icon layers keeps the color transition smooth without animating SVG props.
  const idleIconStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
  const activeIconStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      hitSlop={8}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      android_ripple={{ color: 'transparent', borderless: true }}
      className="flex-1 items-center justify-center">
      <View className="relative h-[52px] w-[52px] items-center justify-center rounded-full">
        <Animated.View
          pointerEvents="none"
          style={glowStyle}
          className="absolute -inset-1.5 rounded-full bg-[#34D399]/30"
        />
        <Animated.View
          style={iconContainerStyle}
          className="h-[52px] w-[52px] items-center justify-center rounded-full border border-white/10">
          <Animated.View
            pointerEvents="none"
            style={idleIconStyle}
            className="absolute inset-0 items-center justify-center">
            <Icon size={22} strokeWidth={2} color={COLORS.iconIdle} />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={activeIconStyle}
            className="absolute inset-0 items-center justify-center">
            <Icon size={22} strokeWidth={2.2} color={COLORS.ink} />
          </Animated.View>
        </Animated.View>
      </View>
    </Pressable>
  );
}

function FeaturedTab({ focused, label, Icon, onPress }: TabButtonProps) {
  const progress = useFocusProgress(focused);
  const { pressed, onPressIn, onPressOut } = usePressFeedback();

  const haloStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 1]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.8, 1.12]) }],
  }));

  const orbStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale:
          interpolate(progress.value, [0, 1], [1, 1.05]) *
          interpolate(pressed.value, [0, 1], [1, 0.93]),
      },
    ],
    backgroundColor: interpolateColor(progress.value, [0, 1], [COLORS.accent, COLORS.accentBright]),
  }));

  return (
    <View className="flex-1 items-center justify-center">
      <Pressable
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        hitSlop={8}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={label}
        android_ripple={{ color: 'transparent', borderless: true }}
        style={{ transform: [{ translateX: -34 }] }}
        className="absolute -top-[34px] left-1/2 h-[68px] w-[68px] items-center justify-center">
        <Animated.View
          pointerEvents="none"
          style={haloStyle}
          className="absolute -inset-3.5 rounded-full bg-[#34D399]/20"
        />
        {/* Masks the bar's top border so the orb sits in a clean notch. */}
        <View
          pointerEvents="none"
          className="absolute -inset-[6px] rounded-full"
          style={{ backgroundColor: COLORS.bar }}
        />
        <Animated.View
          style={[orbStyle, FAB_SHADOW]}
          className="h-[68px] w-[68px] items-center justify-center rounded-full border-[5px] border-[#0A2E25]">
          <Icon size={30} strokeWidth={2.2} color={COLORS.ink} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

function FloatingTabBar({ state, descriptors, navigateToTab, insets }: FloatingTabBarProps) {
  return (
    <View
      pointerEvents="box-none"
      className="absolute bottom-0 left-0 right-0 items-center px-2"
      style={{ paddingBottom: (insets?.bottom ?? 0) + FLOATING_TAB_BAR_BOTTOM_OFFSET }}>
      <View
        accessibilityRole="tablist"
        style={[BAR_SHADOW, { height: FLOATING_TAB_BAR_HEIGHT }]}
        className="w-full max-w-[380px] flex-row items-center rounded-full border border-white/10 bg-[#0A2E25] px-2">
        {state.routes.map((route, index) => {
          const config = TABS.find((tab) => tab.name === route.name);
          if (!config) return null;

          const focused = index === state.index;
          const label = descriptors[route.key]?.options?.title ?? config.label;
          const onPress = () => navigateToTab(route.key);
          const props = { focused, label, Icon: config.Icon, onPress };

          return config.featured ? (
            <FeaturedTab key={route.key} {...props} />
          ) : (
            <TabButton key={route.key} {...props} />
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={FloatingTabBar}
      screenOptions={{
        headerShown: false,
        animation: 'none',
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="wallets" options={{ title: 'Wallets' }} />
      <Tabs.Screen name="assistant" options={{ title: 'Assistant' }} />
      <Tabs.Screen name="activity" options={{ title: 'Activity' }} />
      <Tabs.Screen name="insights" options={{ title: 'Insights' }} />
    </Tabs>
  );
}
