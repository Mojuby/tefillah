import { Platform } from 'react-native';

export const FontSize = {
  xs:    11,
  sm:    13,
  md:    15,
  lg:    17,
  xl:    20,
  xxl:   24,
  xxxl:  30,
  hero:  48,
  timer: 64,
} as const;

export const FontWeight = {
  regular:  '400' as const,
  medium:   '500' as const,
  semibold: '600' as const,
  bold:     '700' as const,
  heavy:    '800' as const,
};

export const LineHeight = {
  tight:   1.2,
  normal:  1.5,
  relaxed: 1.75,
} as const;

export const LetterSpacing = {
  tight:  -0.5,
  normal:  0,
  wide:    0.5,
  wider:   1,
  widest:  2,
} as const;

export const TextStyle = {
  display: {
    fontSize:      FontSize.xxxl,
    fontWeight:    FontWeight.bold,
    letterSpacing: LetterSpacing.tight,
    lineHeight:    FontSize.xxxl * 1.2,
  },
  title: {
    fontSize:   FontSize.xxl,
    fontWeight: FontWeight.bold,
    lineHeight: FontSize.xxl * 1.2,
  },
  heading: {
    fontSize:   FontSize.xl,
    fontWeight: FontWeight.semibold,
    lineHeight: FontSize.xl * 1.5,
  },
  section: {
    fontSize:      FontSize.sm,
    fontWeight:    FontWeight.semibold,
    letterSpacing: LetterSpacing.wider,
    lineHeight:    FontSize.sm * 1.5,
    textTransform: 'uppercase' as const,
  },
  body: {
    fontSize:   FontSize.md,
    fontWeight: FontWeight.regular,
    lineHeight: FontSize.md * 1.5,
  },
  bodyMedium: {
    fontSize:   FontSize.md,
    fontWeight: FontWeight.medium,
    lineHeight: FontSize.md * 1.5,
  },
  caption: {
    fontSize:   FontSize.sm,
    fontWeight: FontWeight.regular,
    lineHeight: FontSize.sm * 1.5,
  },
  captionMedium: {
    fontSize:   FontSize.sm,
    fontWeight: FontWeight.medium,
    lineHeight: FontSize.sm * 1.5,
  },
  label: {
    fontSize:      FontSize.xs,
    fontWeight:    FontWeight.semibold,
    letterSpacing: LetterSpacing.wide,
    lineHeight:    FontSize.xs * 1.5,
  },
  timer: {
    fontSize:      FontSize.timer,
    fontWeight:    FontWeight.heavy,
    letterSpacing: LetterSpacing.tight,
    fontVariant:   ['tabular-nums'] as any,
    ...Platform.select({ ios: { fontFamily: 'System' }, android: {} }),
  },
} as const;