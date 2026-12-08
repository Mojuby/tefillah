import type { ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/use-theme';
import { Spacing, Radius } from '@/constants/spacing';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * A small sheet that slides up from the bottom, for short forms.
 *
 * With edge-to-edge on (Expo SDK 54), Android draws every Modal under the
 * status and navigation bars and no longer resizes it for the keyboard. So:
 * - the sheet's bottom padding includes the gesture-bar inset;
 * - keyboard-controller's KeyboardAvoidingView (which also tracks Modal
 *   windows) lifts the sheet above the keyboard. React Native's own
 *   KeyboardAvoidingView with behavior "height" left inputs under the keyboard.
 */
export function BottomSheet({ visible, onClose, children }: BottomSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' }}
      />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end', paddingTop: insets.top }} pointerEvents="box-none">
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: Radius.xxl,
            borderTopRightRadius: Radius.xxl,
            padding: Spacing.xl,
            paddingBottom: insets.bottom + Spacing.xl,
          }}
        >
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
