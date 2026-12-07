import React from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useTheme } from '@/hooks/use-theme';
import { Spacing, FontSize, FontWeight } from '@/constants/theme';

interface SectionHeaderProps {
  title:      string;
  action?:    React.ReactNode;
  style?:     StyleProp<ViewStyle>;
  uppercase?: boolean;
}

export function SectionHeader({ title, action, style, uppercase = false }: SectionHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.row, style]}>
      <Text
        style={[
          styles.title,
          {
            color:         uppercase ? colors.textSecondary : colors.text,
            textTransform: uppercase ? 'uppercase' : 'none',
            letterSpacing: uppercase ? 1 : 0,
            fontSize:      uppercase ? FontSize.xs : FontSize.lg,
            fontWeight:    uppercase ? FontWeight.semibold : FontWeight.bold,
          },
        ]}
      >
        {title}
      </Text>
      {action && <View>{action}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   Spacing.md,
  },
  title: {
    flex: 1,
  },
});