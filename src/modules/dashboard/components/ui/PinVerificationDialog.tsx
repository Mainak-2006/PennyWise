import { useEffect, useMemo } from 'react';
import { Animated, Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { ShieldAlert, ShieldCheck, X } from 'lucide-react-native';

export type PinVerificationStatus = 'success' | 'error';

export interface PinVerificationDialogProps {
  visible: boolean;
  status: PinVerificationStatus;
  title: string;
  message: string;
  actionLabel?: string;
  caption?: string;
  onAction?: () => void;
  onDismiss?: () => void;
}

const THEME = {
  success: {
    iconBackground: '#E5F0E8',
    iconColor: '#173F35',
    buttonBackground: '#173F35',
    Icon: ShieldCheck,
  },
  error: {
    iconBackground: '#FDECEC',
    iconColor: '#C0392B',
    buttonBackground: '#C0392B',
    Icon: ShieldAlert,
  },
} as const;

export function PinVerificationDialog({
  visible,
  status,
  title,
  message,
  actionLabel,
  caption,
  onAction,
  onDismiss,
}: PinVerificationDialogProps) {
  const opacity = useMemo(() => new Animated.Value(0), []);
  const scale = useMemo(() => new Animated.Value(0.92), []);
  const shake = useMemo(() => new Animated.Value(0), []);

  const theme = THEME[status];
  const Icon = theme.Icon;
  const dismissible = status === 'error';
  const handleDismiss = () => {
    if (dismissible) onDismiss?.();
  };

  useEffect(() => {
    if (!visible) return;

    opacity.setValue(0);
    scale.setValue(0.92);
    shake.setValue(0);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();

    if (status === 'error') {
      Animated.sequence([
        Animated.timing(shake, { toValue: -8, duration: 55, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 8, duration: 90, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -5, duration: 80, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, status, opacity, scale, shake]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleDismiss}>
      <View className="flex-1 items-center justify-center bg-black/45 px-6">
        <Pressable className="absolute inset-0" onPress={handleDismiss} />

        <Animated.View
          style={{
            opacity,
            transform: [{ scale }, { translateX: shake }],
            shadowColor: '#173F35',
            shadowOffset: { width: 0, height: 12 },
            shadowOpacity: 0.14,
            shadowRadius: 24,
            elevation: 12,
          }}
          className="w-full max-w-[340px] rounded-[28px] bg-white px-6 pb-6 pt-8">
          {dismissible && (
            <TouchableOpacity
              onPress={handleDismiss}
              hitSlop={12}
              className="absolute right-4 top-4 h-8 w-8 items-center justify-center rounded-full bg-gray-100"
              accessibilityLabel="Close">
              <X size={16} color="#6B7280" />
            </TouchableOpacity>
          )}

          <View
            style={{ backgroundColor: theme.iconBackground }}
            className="h-16 w-16 items-center justify-center rounded-[22px]">
            <Icon size={30} color={theme.iconColor} />
          </View>

          <Text className="mt-5 text-center text-xl font-extrabold text-[#173F35]">{title}</Text>
          <Text className="mt-2 text-center text-sm leading-6 text-gray-500">{message}</Text>

          <TouchableOpacity
            onPress={onAction ?? handleDismiss}
            activeOpacity={0.85}
            style={{ backgroundColor: theme.buttonBackground }}
            className="mt-7 h-12 w-full items-center justify-center rounded-2xl">
            <Text className="text-base font-semibold text-white">
              {actionLabel ?? (status === 'success' ? 'Continue' : 'Try again')}
            </Text>
          </TouchableOpacity>

          {caption && <Text className="mt-3 text-center text-xs text-gray-400">{caption}</Text>}
        </Animated.View>
      </View>
    </Modal>
  );
}

export default PinVerificationDialog;
