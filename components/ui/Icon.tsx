import React from 'react';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';

type IconSet = 'ion' | 'fa5' | 'mci';

interface IconProps {
  set?:   IconSet;
  name:   string;
  size?:  number;
  color?: string;
}

export function Icon({ set = 'ion', name, size, color }: IconProps) {
  const { colors, fontSize } = useTheme();
  const resolvedSize  = size  ?? fontSize.lg;
  const resolvedColor = color ?? colors.text;

  switch (set) {
    case 'fa5':
      return <FontAwesome5 name={name as any} size={resolvedSize} color={resolvedColor} />;
    case 'mci':
      return <MaterialCommunityIcons name={name as any} size={resolvedSize} color={resolvedColor} />;
    default:
      return <Ionicons name={name as any} size={resolvedSize} color={resolvedColor} />;
  }
}