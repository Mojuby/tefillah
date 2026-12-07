import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/hooks/use-theme';

interface BrandMarkProps {
  size?: number;
  /** Doorway colour. Defaults to the theme's primary. */
  color?: string;
  /** The light inside. Defaults to the theme's accent. */
  lightColor?: string;
}

/**
 * The Tefillah "inner room" mark: an arched doorway with a light inside,
 * from Matthew 6:6. Brand reference: Tefillah brand identity artifact.
 */
export function BrandMark({ size = 96, color, lightColor }: BrandMarkProps) {
  const { colors } = useTheme();
  const stroke = color ?? colors.primary;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Tefillah">
      <Path d="M24 90V44A26 26 0 0 1 76 44V90" fill="none" stroke={stroke} strokeWidth={7} strokeLinecap="round" />
      <Path d="M12 90H88" stroke={stroke} strokeWidth={7} strokeLinecap="round" />
      <Path d="M50 42C56 51 59 56 59 61A9 9 0 0 1 41 61C41 56 44 51 50 42Z" fill={lightColor ?? colors.accent} />
    </Svg>
  );
}
