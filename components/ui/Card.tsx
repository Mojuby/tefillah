import React from 'react';
import { View, StyleSheet, type ViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { Radius, Spacing, Shadow } from '@/constants/theme';

interface CardProps extends ViewProps {
  children: React.ReactNode;
  style?:   StyleProp<ViewStyle>;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  shadow?:  'none' | 'sm' | 'md' | 'lg';
}

export function Card({
  children,
  style,
  padding = 'md',
  shadow  = 'sm',
  ...rest
}: CardProps) {
  const { colors } = useTheme();

  const paddingMap = { none: 0, sm: Spacing.sm, md: Spacing.lg, lg: Spacing.xl };
  const shadowStyle = shadow !== 'none' ? Shadow[shadow] : {};

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor:     colors.borderLight,
          shadowColor:     colors.shadow,
          padding:         paddingMap[padding],
        },
        shadowStyle,
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth:  1,
    overflow:     'hidden',
  },
});