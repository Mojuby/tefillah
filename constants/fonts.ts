import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';
import {
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
} from '@expo-google-fonts/outfit';

// Passed to useFonts() in app/_layout.tsx.
export const FontAssets = {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
};

// Text at or above this size is "display" text (screen titles, the wordmark,
// the timer) and uses Outfit. Everything smaller uses Manrope.
export const DISPLAY_MIN_SIZE = 22;

type Weight = '400' | '500' | '600' | '700' | '800';

function normaliseWeight(w: unknown): Weight {
  if (w === 'bold') return '700';
  if (w === 'normal' || w == null) return '400';
  const n = Number(w);
  if (Number.isNaN(n)) return '400';
  if (n >= 800) return '800';
  if (n >= 700) return '700';
  if (n >= 600) return '600';
  if (n >= 500) return '500';
  return '400';
}

/**
 * Custom fonts on Android ignore fontWeight, so each weight is its own
 * family. This picks the loaded family for a weight and size.
 */
export function fontFamilyFor(weight: unknown, size?: number): string {
  const w = normaliseWeight(weight);
  if (size != null && size >= DISPLAY_MIN_SIZE) {
    // Outfit is loaded at 500-700; lighter display text uses Medium.
    if (w === '800' || w === '700') return 'Outfit_700Bold';
    if (w === '600') return 'Outfit_600SemiBold';
    return 'Outfit_500Medium';
  }
  switch (w) {
    case '800': return 'Manrope_800ExtraBold';
    case '700': return 'Manrope_700Bold';
    case '600': return 'Manrope_600SemiBold';
    case '500': return 'Manrope_500Medium';
    default:    return 'Manrope_400Regular';
  }
}
