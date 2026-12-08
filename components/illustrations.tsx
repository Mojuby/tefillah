import { memo } from 'react';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

/**
 * Tefillah illustrations. Flat, layered scenes in the brand palette, built
 * around the brand's symbols: the inner room (Matthew 6:6), the lamp, and
 * still water (Psalm 23:2). Drawn in SVG so they stay sharp at any size and
 * add nothing to the app's download size.
 *
 * Every scene scales to the width it is given and keeps its aspect ratio.
 */

const C = {
  deep: '#0F4C55',
  still: '#0A363D',
  night: '#08292E',
  teal: '#2E7C80',
  sage: '#5FA9A0',
  shallows: '#9FE0D4',
  foam: '#EAF5F3',
  sand: '#F2D7A6',
  sandLight: '#F6E9D2',
  peach: '#F4BE95',
  glow: '#F8CF7F',
  flame: '#F5A63C',
  lamp: '#B9792E',
  lampDark: '#8A5520',
  cream: '#FFF7E8',
};

interface SceneProps {
  width: number;
  /** Optional height; defaults to the scene's own aspect ratio. */
  height?: number;
}

// ---------------------------------------------------------------------------
// Lamp
// ---------------------------------------------------------------------------

interface LampProps {
  size: number;
  lit?: boolean;
  /** 0..1, how big the flame is (e.g. minutes prayed relative to the week's best). */
  flame?: number;
  /** Colour of an unlit lamp. */
  unlitColor?: string;
}

/** A small clay oil lamp, lit or unlit. */
export const Lamp = memo(function Lamp({ size, lit = true, flame = 1, unlitColor = '#DCE6E4' }: LampProps) {
  const f = 0.55 + 0.45 * Math.max(0, Math.min(1, flame));
  const id = `lampglow${lit ? 1 : 0}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <RadialGradient id={id} cx="38" cy="24" r="26" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={C.glow} stopOpacity={0.55} />
          <Stop offset="1" stopColor={C.glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {lit && <Circle cx={38} cy={24} r={26 * f} fill={`url(#${id})`} />}
      {/* flame */}
      {lit ? (
        <G transform={`translate(41 34) scale(${f}) translate(-41 -34)`}>
          <Path d="M41 10C47 19 50 24 50 28.5A9 9 0 0 1 32 28.5C32 24 35 19 41 10Z" fill={C.flame} />
          <Path d="M41 18C44.5 23 46 26 46 28.5A5 5 0 0 1 36 28.5C36 26 37.5 23 41 18Z" fill={C.cream} />
        </G>
      ) : (
        <Path d="M41 33V29" stroke="#9DB8B5" strokeWidth={2} strokeLinecap="round" />
      )}
      {/* body */}
      <Path d="M8 42C8 36 18 33 30 33H44L55 36C57 37 57 39 55 40L46 42C46 49 38 54 27 54C16 54 8 49 8 42Z" fill={lit ? C.lamp : unlitColor} />
      <Path d="M8 42C8 49 16 54 27 54C38 54 46 49 46 42C40 46 15 46 8 42Z" fill={lit ? C.lampDark : '#C9D6D4'} />
      <Ellipse cx={24} cy={36.5} rx={7} ry={2} fill={lit ? C.lampDark : '#C9D6D4'} />
      {/* handle */}
      <Path d="M8 40C3 40 2 34 6 33" stroke={lit ? C.lamp : unlitColor} strokeWidth={3} fill="none" strokeLinecap="round" />
    </Svg>
  );
});

// ---------------------------------------------------------------------------
// Inner room: an arched doorway opening onto still water at dawn, a lamp on
// the threshold. The doorway's centre is left calm so text can sit on it.
// ---------------------------------------------------------------------------

/** Where the doorway sits in InnerRoomScene, as fractions of the scene's width/height. */
export const INNER_ROOM_DOOR = { left: 95 / 360, right: 265 / 360, top: 70 / 300, bottom: 262 / 300 };

export const InnerRoomScene = memo(function InnerRoomScene({ width, height, glowing = false }: SceneProps & { glowing?: boolean }) {
  const h = height ?? (width * 300) / 360;
  const arch = 'M95 262V155A85 85 0 0 1 265 155V262Z';
  return (
    <Svg width={width} height={h} viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="ir-wall" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.deep} />
          <Stop offset="1" stopColor={C.still} />
        </LinearGradient>
        <LinearGradient id="ir-sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.sandLight} />
          <Stop offset="0.65" stopColor={C.peach} />
          <Stop offset="1" stopColor={C.sand} />
        </LinearGradient>
        <LinearGradient id="ir-water" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.shallows} />
          <Stop offset="1" stopColor={C.sage} />
        </LinearGradient>
        <RadialGradient id="ir-sun" cx="180" cy="222" r="70" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={C.cream} stopOpacity={1} />
          <Stop offset="0.35" stopColor={C.cream} stopOpacity={0.7} />
          <Stop offset="1" stopColor={C.cream} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="ir-spill" cx="180" cy="262" r="140" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={C.glow} stopOpacity={glowing ? 0.55 : 0.35} />
          <Stop offset="1" stopColor={C.glow} stopOpacity={0} />
        </RadialGradient>
        <ClipPath id="ir-door">
          <Path d={arch} />
        </ClipPath>
      </Defs>

      {/* wall */}
      <Rect x={0} y={0} width={360} height={300} fill="url(#ir-wall)" />
      <G opacity={0.08} stroke={C.foam} strokeWidth={1}>
        <Path d="M0 60H70M20 110H80M0 160H60M290 80H360M300 140H360M280 200H340" />
      </G>

      {/* the view through the door */}
      <G clipPath="url(#ir-door)">
        <Rect x={95} y={60} width={170} height={210} fill="url(#ir-sky)" />
        <Circle cx={180} cy={222} r={70} fill="url(#ir-sun)" />
        <Circle cx={180} cy={222} r={20} fill={C.cream} />
        <Path d="M95 226C130 206 160 214 190 222C220 230 245 212 265 208V262H95Z" fill={C.sage} opacity={0.55} />
        <Path d="M95 234C125 224 150 230 180 236C215 242 240 232 265 228V262H95Z" fill={C.teal} opacity={0.7} />
        <Rect x={95} y={238} width={170} height={30} fill="url(#ir-water)" />
        <G stroke={C.cream} strokeWidth={2} strokeLinecap="round" opacity={0.85}>
          <Path d="M164 245H196M170 252H190M176 258H184" />
        </G>
        {/* birds */}
        <G stroke={C.still} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.55}>
          <Path d="M222 196q4 -4 8 0q4 -4 8 0" />
          <Path d="M238 206q3 -3 6 0q3 -3 6 0" />
        </G>
      </G>

      {/* door frame */}
      <Path d="M95 262V155A85 85 0 0 1 265 155V262" fill="none" stroke={C.sand} strokeWidth={7} strokeLinejoin="round" />

      {/* floor and spilled light */}
      <Rect x={0} y={262} width={360} height={38} fill={C.night} />
      <Path d="M95 262H265L330 300H30Z" fill="url(#ir-spill)" />

      {/* olive branch */}
      <G>
        <Path d="M0 28C30 36 52 52 66 78" stroke={C.sage} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        {[
          [14, 30, -20], [28, 38, 30], [38, 44, -10], [48, 54, 40], [56, 62, 0], [62, 72, 50],
        ].map(([x, y, r], i) => (
          <Ellipse key={i} cx={x} cy={y} rx={8} ry={3.2} fill={i % 2 ? C.sage : C.shallows} transform={`rotate(${r} ${x} ${y})`} />
        ))}
      </G>

      {/* lamp on the threshold */}
      <G transform="translate(214 230) scale(0.75)">
        <Circle cx={38} cy={24} r={glowing ? 40 : 30} fill={C.glow} opacity={glowing ? 0.28 : 0.18} />
        <Path d="M41 10C47 19 50 24 50 28.5A9 9 0 0 1 32 28.5C32 24 35 19 41 10Z" fill={C.flame} />
        <Path d="M41 18C44.5 23 46 26 46 28.5A5 5 0 0 1 36 28.5C36 26 37.5 23 41 18Z" fill={C.cream} />
        <Path d="M8 42C8 36 18 33 30 33H44L55 36C57 37 57 39 55 40L46 42C46 49 38 54 27 54C16 54 8 49 8 42Z" fill={C.lamp} />
        <Path d="M8 42C8 49 16 54 27 54C38 54 46 49 46 42C40 46 15 46 8 42Z" fill={C.lampDark} />
      </G>
    </Svg>
  );
});

// ---------------------------------------------------------------------------
// Still waters: hills and calm water at sunrise (Psalm 23).
// ---------------------------------------------------------------------------

export const StillWatersScene = memo(function StillWatersScene({ width, height }: SceneProps) {
  const h = height ?? (width * 170) / 360;
  return (
    <Svg width={width} height={h} viewBox="0 0 360 170" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="sw-sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FCEBD3" />
          <Stop offset="1" stopColor={C.peach} />
        </LinearGradient>
        <LinearGradient id="sw-water" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.shallows} />
          <Stop offset="1" stopColor={C.teal} />
        </LinearGradient>
      </Defs>
      <Rect width={360} height={170} fill="url(#sw-sky)" />
      <Circle cx={250} cy={92} r={34} fill={C.cream} opacity={0.6} />
      <Circle cx={250} cy={92} r={22} fill={C.cream} />
      <Path d="M0 98C50 70 90 76 130 92C170 108 200 80 250 84C300 88 330 74 360 70V120H0Z" fill={C.sage} opacity={0.6} />
      <Path d="M0 112C40 96 80 100 120 108C170 118 220 100 270 104C310 107 340 100 360 96V125H0Z" fill={C.deep} opacity={0.85} />
      <Rect y={118} width={360} height={52} fill="url(#sw-water)" />
      <G stroke={C.cream} strokeWidth={2.5} strokeLinecap="round" opacity={0.8}>
        <Path d="M226 130H274M234 140H266M242 150H258" />
      </G>
      {/* reeds */}
      <G stroke={C.still} strokeWidth={2} strokeLinecap="round">
        <Path d="M30 170C30 150 28 138 24 126M38 170C38 152 40 140 46 130M46 170C46 158 45 150 42 142" />
      </G>
      <Ellipse cx={24} cy={124} rx={2.5} ry={7} fill={C.still} />
      <Ellipse cx={46} cy={128} rx={2.5} ry={7} fill={C.still} />
      <G stroke={C.still} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.5}>
        <Path d="M90 44q5 -5 10 0q5 -5 10 0" />
        <Path d="M116 30q4 -4 8 0q4 -4 8 0" />
      </G>
    </Svg>
  );
});

// ---------------------------------------------------------------------------
// Circle: lamps gathered in a ring around one light ("where two or three are
// gathered", Matthew 18:20).
// ---------------------------------------------------------------------------

export const CircleScene = memo(function CircleScene({ width, height }: SceneProps) {
  const h = height ?? (width * 170) / 360;
  const lamps = Array.from({ length: 7 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 7 + Math.PI / 2;
    return { x: 180 + Math.cos(a) * 112, y: 126 + Math.sin(a) * 28, s: 0.62 + 0.18 * Math.sin(a) };
  }).sort((a, b) => a.y - b.y);
  return (
    <Svg width={width} height={h} viewBox="0 0 360 170" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="cs-bg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.deep} />
          <Stop offset="1" stopColor={C.night} />
        </LinearGradient>
        <RadialGradient id="cs-glow" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={C.glow} stopOpacity={0.45} />
          <Stop offset="0.6" stopColor={C.glow} stopOpacity={0.12} />
          <Stop offset="1" stopColor={C.glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={360} height={170} fill="url(#cs-bg)" />
      {[[40, 30], [80, 18], [300, 26], [330, 52], [250, 14], [120, 40], [20, 70]].map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={i % 3 ? 1.2 : 1.8} fill={C.cream} opacity={0.7} />
      ))}
      <Ellipse cx={180} cy={126} rx={170} ry={64} fill="url(#cs-glow)" />
      <Ellipse cx={180} cy={132} rx={118} ry={26} fill="none" stroke={C.sand} strokeOpacity={0.25} strokeWidth={1.5} />
      {lamps.map((l, i) => (
        <G key={i} transform={`translate(${l.x - 32 * l.s} ${l.y - 40 * l.s}) scale(${l.s})`}>
          <Circle cx={38} cy={24} r={22} fill={C.glow} opacity={0.18} />
          <Path d="M41 10C47 19 50 24 50 28.5A9 9 0 0 1 32 28.5C32 24 35 19 41 10Z" fill={C.flame} />
          <Path d="M41 18C44.5 23 46 26 46 28.5A5 5 0 0 1 36 28.5C36 26 37.5 23 41 18Z" fill={C.cream} />
          <Path d="M8 42C8 36 18 33 30 33H44L55 36C57 37 57 39 55 40L46 42C46 49 38 54 27 54C16 54 8 49 8 42Z" fill={C.lamp} />
          <Path d="M8 42C8 49 16 54 27 54C38 54 46 49 46 42C40 46 15 46 8 42Z" fill={C.lampDark} />
        </G>
      ))}
    </Svg>
  );
});

// ---------------------------------------------------------------------------
// The way: a path winding up through hills to the doorway on the hill top.
// ---------------------------------------------------------------------------

export const PathScene = memo(function PathScene({ width, height }: SceneProps) {
  const h = height ?? (width * 170) / 360;
  return (
    <Svg width={width} height={h} viewBox="0 0 360 170" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="ps-sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.foam} />
          <Stop offset="1" stopColor="#FBE6CB" />
        </LinearGradient>
      </Defs>
      <Rect width={360} height={170} fill="url(#ps-sky)" />
      <Circle cx={262} cy={46} r={30} fill={C.cream} />
      <Circle cx={262} cy={46} r={44} fill={C.glow} opacity={0.18} />
      <Path d="M0 120C60 90 120 96 170 104C230 114 290 70 360 78V170H0Z" fill={C.shallows} />
      <Path d="M150 104C190 76 230 64 262 66C300 68 330 90 360 100V170H120Z" fill={C.sage} />
      <Path d="M0 140C70 120 150 128 220 138C280 146 320 134 360 128V170H0Z" fill={C.teal} />
      <Path d="M0 156C80 146 170 150 240 158C300 164 340 158 360 154V170H0Z" fill={C.deep} />
      {/* path */}
      <Path d="M70 170C110 150 180 150 170 132C160 116 230 112 250 92C258 84 260 78 262 74" stroke={C.sand} strokeWidth={6} fill="none" strokeLinecap="round" />
      {/* doorway on the hill */}
      <Path d="M250 74V56A12 12 0 0 1 274 56V74" fill={C.still} />
      <Path d="M262 54C264 57 265 59 265 61A3 3 0 0 1 259 61C259 59 260 57 262 54Z" fill={C.flame} />
      <Path d="M246 74H278" stroke={C.still} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
});
