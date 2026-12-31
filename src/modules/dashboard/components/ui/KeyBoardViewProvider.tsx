import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type KeyboardViewContextValue = {
  keyboardVisible: boolean;
  keyboardHeight: number;
};

const KeyboardViewContext = createContext<KeyboardViewContextValue>({
  keyboardVisible: false,
  keyboardHeight: 0,
});

const KeyboardViewActiveContext = createContext(false);

export function useKeyboardView() {
  return useContext(KeyboardViewContext);
}

type KeyBoardViewProviderProps = {
  children: React.ReactNode;
  /** Extra offset for headers / fixed top bars when avoiding the keyboard. */
  keyboardVerticalOffset?: number;
  /** Render children inside a ScrollView that keeps the focused input visible. */
  withScroll?: boolean;
  /** Style applied to the outer KeyboardAvoidingView. */
  style?: StyleProp<ViewStyle>;
  /** Style applied to the ScrollView content container when `withScroll` is true. */
  contentContainerStyle?: StyleProp<ViewStyle>;
  /**
   * When false, disables keyboard avoidance (useful for screens that manage their own layout).
   * Defaults to true.
   */
  enabled?: boolean;
};

/**
 * KeyBoardViewProvider keeps the focused input visible when the keyboard opens and
 * restores the original screen layout when the keyboard closes.
 *
 * Wrap a screen (or the app shell) with this component so text inputs are never hidden
 * behind the keyboard. Nested usages automatically defer to the nearest parent provider
 * to avoid double keyboard offsets.
 */
export function KeyBoardViewProvider({
  children,
  keyboardVerticalOffset,
  withScroll = false,
  style,
  contentContainerStyle,
  enabled = true,
}: KeyBoardViewProviderProps) {
  const isNested = useContext(KeyboardViewActiveContext);
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardVisible(true);
      setKeyboardHeight(event.endCoordinates?.height ?? 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const contextValue = useMemo(
    () => ({ keyboardVisible, keyboardHeight }),
    [keyboardVisible, keyboardHeight]
  );

  // If a parent provider is already handling keyboard avoidance, don't double-apply offsets.
  // We still forward keyboard visibility context and optionally provide scrolling for inputs.
  if (isNested || !enabled) {
    if (withScroll) {
      return (
        <KeyboardViewContext.Provider value={contextValue}>
          <ScrollView
            contentContainerStyle={[{ flexGrow: 1 }, contentContainerStyle]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}
            bounces={false}>
            {children}
          </ScrollView>
        </KeyboardViewContext.Provider>
      );
    }

    return (
      <KeyboardViewContext.Provider value={contextValue}>{children}</KeyboardViewContext.Provider>
    );
  }

  const offset = keyboardVerticalOffset ?? (Platform.OS === 'ios' ? insets.top : 0);

  const content = withScroll ? (
    <ScrollView
      contentContainerStyle={[{ flexGrow: 1 }, contentContainerStyle]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      showsVerticalScrollIndicator={false}
      bounces={false}>
      {children}
    </ScrollView>
  ) : (
    children
  );

  return (
    <KeyboardViewActiveContext.Provider value={true}>
      <KeyboardViewContext.Provider value={contextValue}>
        <KeyboardAvoidingView
          style={[{ flex: 1 }, style]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={offset}
          enabled={enabled}>
          {content}
        </KeyboardAvoidingView>
      </KeyboardViewContext.Provider>
    </KeyboardViewActiveContext.Provider>
  );
}

export default KeyBoardViewProvider;
