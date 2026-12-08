import { forwardRef, useState } from 'react';
import { View, Pressable, type TextInput as RNTextInput, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TextInput } from '@/components/ui/app-text';
import { useTheme } from '@/hooks/use-theme';
import { Spacing, Radius } from '@/constants/spacing';
import { FontSize } from '@/constants/typography';

/** Themed text field. Sets text and placeholder colours so it stays readable in dark mode. */
export const FormInput = forwardRef<RNTextInput, TextInputProps>(function FormInput({ style, ...rest }, ref) {
  const { colors } = useTheme();
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.textTertiary}
      style={[
        {
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: Radius.md,
          paddingHorizontal: Spacing.lg,
          paddingVertical: 14,
          fontSize: FontSize.md,
          marginBottom: Spacing.md,
          color: colors.text,
          backgroundColor: colors.backgroundAlt,
        },
        style,
      ]}
      {...rest}
    />
  );
});

/** Password field with a show/hide toggle. */
export const PasswordInput = forwardRef<RNTextInput, TextInputProps>(function PasswordInput(props, ref) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md, backgroundColor: colors.backgroundAlt, marginBottom: Spacing.md }}>
      <TextInput
        ref={ref}
        placeholderTextColor={colors.textTertiary}
        style={{ flex: 1, paddingHorizontal: Spacing.lg, paddingVertical: 14, fontSize: FontSize.md, color: colors.text }}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        {...props}
      />
      <Pressable
        onPress={() => setVisible((v) => !v)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Hide password' : 'Show password'}
        style={{ paddingHorizontal: Spacing.md, paddingVertical: 12 }}
      >
        <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textTertiary} />
      </Pressable>
    </View>
  );
});
