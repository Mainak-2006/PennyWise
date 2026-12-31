import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Geometry of the floating tab bar in app/(tabs)/_layout.tsx. */
export const FLOATING_TAB_BAR_HEIGHT = 76;
export const FLOATING_TAB_BAR_BOTTOM_OFFSET = 16;
export const FLOATING_TAB_BAR_FAB_OVERHANG = 34;

/**
 * Bottom padding for scrollable content inside (tabs) screens so the last
 * section clears the floating bar, its safe-area inset, and the raised FAB.
 */
export function useTabBarClearance(extra = 16): number {
  const insets = useSafeAreaInsets();
  return (
    insets.bottom +
    FLOATING_TAB_BAR_BOTTOM_OFFSET +
    FLOATING_TAB_BAR_HEIGHT +
    FLOATING_TAB_BAR_FAB_OVERHANG +
    extra
  );
}
