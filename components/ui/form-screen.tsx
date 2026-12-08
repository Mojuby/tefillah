import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/use-theme';
import { Layout, Spacing } from '@/constants/spacing';

interface FormScreenProps {
  children: ReactNode;
  /** Vertically centre the content when it is shorter than the screen. */
  centered?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * Screen wrapper for forms. The app runs edge-to-edge on Android, so:
 * - content is padded by the safe-area insets (status bar, gesture bar);
 * - KeyboardAwareScrollView scrolls the focused input above the keyboard.
 *   (KeyboardAvoidingView with behavior "height" did not reliably do this
 *   under edge-to-edge, so the keyboard could cover inputs and buttons.)
 * - the first tap on a button while the keyboard is open still presses it.
 */
export function FormScreen({ children, centered, contentStyle }: FormScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAwareScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[
        {
          flexGrow: 1,
          justifyContent: centered ? 'center' : 'flex-start',
          paddingTop: insets.top + Spacing.xl,
          paddingBottom: insets.bottom + Spacing.xl,
          paddingHorizontal: Layout.screenPaddingH,
        },
        contentStyle,
      ]}
      bottomOffset={Spacing.xl}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </KeyboardAwareScrollView>
  );
}
