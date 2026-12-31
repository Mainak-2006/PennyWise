import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Redirect, useFocusEffect } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { hasStoredPin } from '@/security/pin';

type GateTarget = '/(auth)/pin-lock' | '/(auth)/onboarding';

export default function IndexGate() {
  const [target, setTarget] = useState<GateTarget | null>(null);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      const resolveGate = async () => {
        try {
          const pinExists = await hasStoredPin();
          if (!mounted) return;
          setTarget(pinExists ? '/(auth)/pin-lock' : '/(auth)/onboarding');
        } catch {
          if (!mounted) return;
          setTarget('/(auth)/onboarding');
        } finally {
          await SplashScreen.hideAsync().catch(() => {});
        }
      };

      void resolveGate();

      return () => {
        mounted = false;
      };
    }, [])
  );

  if (target) {
    return <Redirect href={target} />;
  }

  return <View style={{ flex: 1, backgroundColor: '#F6FAF7' }} />;
}
