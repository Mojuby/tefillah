import React from 'react';
import {
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useTheme } from '@/hooks/use-theme';
import { Radius, Spacing, FontSize, FontWeight } from '@/constants/theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size    = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label?:      string;
  onPress:     () => void;
  variant?:    Variant;
  size?:       Size;
  disabled?:   boolean;
  loading?:    boolean;
  fullWidth?:  boolean;
  style?:      StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  icon?:       React.ReactNode;
}

export function Button({
  label,
  onPress,
  variant   = 'primary',
  size      = 'md',
  disabled  = false,
  loading   = false,
  fullWidth = true,
  style,
  labelStyle,
  icon,
}: ButtonProps) {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;

  const variantMap: Record<Variant, { bg: string; text: string; border?: string }> = {
    primary:   { bg: colors.primary,      text: colors.textOnPrimary },
    secondary: { bg: colors.primaryLight, text: colors.primary, border: colors.primary },
    ghost:     { bg: 'transparent',       text: colors.primary, border: colors.border },
    danger:    { bg: colors.error,        text: '#FFFFFF' },
  };

  const sizeMap: Record<Size, { py: number; px: number; fs: number; r: number }> = {
    sm: { py: Spacing.sm,  px: Spacing.md, fs: FontSize.sm, r: Radius.md },
    md: { py: Spacing.md,  px: Spacing.lg, fs: FontSize.md, r: Radius.lg },
    lg: { py: Spacing.lg,  px: Spacing.xl, fs: FontSize.lg, r: Radius.xl },
  };

  const v = variantMap[variant];
  const s = sizeMap[size];

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.75}
      style={[
        styles.base,
        {
          backgroundColor:   v.bg,
          borderColor:       v.border ?? 'transparent',
          borderWidth:       v.border ? 1.5 : 0,
          paddingVertical:   s.py,
          paddingHorizontal: s.px,
          borderRadius:      s.r,
          width:             fullWidth ? '100%' : undefined,
          opacity:           isDisabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.text} size="small" />
      ) : (
        <>
          {icon}
          {label && (
            <Text style={[styles.label, { color: v.text, fontSize: s.fs }, labelStyle]}>
              {label}
            </Text>
          )}
        </>
      )}
    </TouchableOpacity>
  );
}

interface IconButtonProps {
  children:  React.ReactNode;
  onPress:   () => void;
  size?:     number;
  bg?:       string;
  disabled?: boolean;
  style?:    StyleProp<ViewStyle>;
}

export function IconButton({
  children,
  onPress,
  size     = 40,
  bg,
  disabled = false,
  style,
}: IconButtonProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.75}
      style={[
        styles.iconBtn,
        {
          width:           size,
          height:          size,
          borderRadius:    size / 2,
          backgroundColor: bg ?? colors.surface,
          borderColor:     colors.borderLight,
          shadowColor:     colors.shadow,
        },
        style,
      ]}
    >
      {children}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            Spacing.sm,
  },
  label: {
    fontWeight: FontWeight.semibold,
    textAlign:  'center',
  },
  iconBtn: {
    alignItems:    'center',
    justifyContent:'center',
    borderWidth:   1,
    shadowOffset:  { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius:  8,
    elevation:     3,
  },
});