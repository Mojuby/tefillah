import Svg, { Path, Defs, RadialGradient, Stop, G, Ellipse } from 'react-native-svg';
import { View } from 'react-native';

interface TavIconProps {
  size?: number;
  primaryColor?: string;
  accentColor?: string;
}

export function TavIcon({
  size = 120,
  primaryColor = '#5B7B6F',
  accentColor = '#E8C4A0',
}: TavIconProps) {
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Defs>
          <RadialGradient id="bgGrad" cx="50%" cy="40%" r="60%">
            <Stop offset="0%" stopColor={accentColor} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={primaryColor} stopOpacity="0.08" />
          </RadialGradient>
          <RadialGradient id="charGrad" cx="40%" cy="30%" r="70%">
            <Stop offset="0%" stopColor={primaryColor} stopOpacity="0.9" />
            <Stop offset="100%" stopColor={primaryColor} stopOpacity="1" />
          </RadialGradient>
        </Defs>

        {/* Soft glow background circle */}
        <Ellipse
          cx="60"
          cy="62"
          rx="48"
          ry="44"
          fill="url(#bgGrad)"
        />

        {/* ת Hebrew character — Tav */}
        {/* Rendered as clean geometric paths */}
        <G transform="translate(22, 18)">
          {/* Top horizontal bar */}
          <Path
            d="M8 12 L68 12 Q72 12 72 16 L72 22 Q72 26 68 26 L8 26 Q4 26 4 22 L4 16 Q4 12 8 12 Z"
            fill="url(#charGrad)"
          />
          {/* Left vertical leg */}
          <Path
            d="M4 22 L4 72 Q4 78 10 80 Q16 82 20 78 L20 72 L16 70 L16 26 L4 26 Z"
            fill="url(#charGrad)"
          />
          {/* Right vertical leg */}
          <Path
            d="M56 22 L56 62 Q56 68 60 72 Q64 76 68 74 Q72 72 72 68 L72 26 L60 26 L60 22 Z"
            fill="url(#charGrad)"
          />
        </G>

        {/* Subtle accent dot */}
        <Ellipse
          cx="88"
          cy="32"
          rx="5"
          ry="5"
          fill={accentColor}
          opacity="0.6"
        />
      </Svg>
    </View>
  );
}