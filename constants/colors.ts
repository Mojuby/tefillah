// Brand: "Inner room" mark in Still Waters colours (Dec 2026).
// Deep water leads, Sand is the light kept inside, Lamplight is Sand
// deepened so it stays visible on pale screens.
export const Palette = {
  water50:  '#F4F8F7',
  water100: '#EAF5F3', // Foam
  water150: '#DCEEEB',
  water200: '#D5E3E1',
  water300: '#9FE0D4', // Shallows
  water350: '#C9F0E8',
  water500: '#0F4C55', // Deep water
  water600: '#0F363C',
  water700: '#0A363D', // Still
  water800: '#0A2A2F',
  water900: '#0F2E33',

  sand100:      '#F6E9D2',
  sand300:      '#F2D7A6', // Sand
  sand700:      '#5A4422',
  lamplight:    '#B9792E',

  slate400: '#9DB8B5',
  slate500: '#4E6B6F',
  slate600: '#6F8A8D',
  slate700: '#1F5057',

  white:   '#FFFFFF',

  error:   '#C0392B',
  success: '#2D7A4F',
  warning: '#C87941',
} as const;

export interface ColorTokens {
  background:          string;
  backgroundAlt:       string;
  backgroundSecondary: string;
  surface:             string;
  surfaceAlt:          string;

  primary:             string;
  primaryLight:        string;
  primaryDark:         string;

  accent:              string;
  accentLight:         string;

  text:                string;
  textSecondary:       string;
  textTertiary:        string;
  textOnPrimary:       string;
  timerText:           string;

  border:              string;
  borderLight:         string;

  shadow:              string;

  error:               string;
  success:             string;
  warning:             string;

  tabBar:              string;
  tabBarBorder:        string;
  tabBarActive:        string;
  tabBarInactive:      string;
}

export const LightColors: ColorTokens = {
  background:          Palette.water50,
  backgroundAlt:       Palette.white,
  backgroundSecondary: Palette.water100,
  surface:             Palette.white,
  surfaceAlt:          Palette.water100,

  primary:             Palette.water500,
  primaryLight:        Palette.water150,
  primaryDark:         Palette.water700,

  accent:              Palette.lamplight,
  accentLight:         Palette.sand100,

  text:                Palette.water900,
  textSecondary:       Palette.slate500,
  textTertiary:        Palette.slate600,
  textOnPrimary:       Palette.white,
  timerText:           Palette.water900,

  border:              Palette.water200,
  borderLight:         Palette.water100,

  shadow:              Palette.water800,

  error:               Palette.error,
  success:             Palette.success,
  warning:             Palette.warning,

  tabBar:              Palette.white,
  tabBarBorder:        Palette.water200,
  tabBarActive:        Palette.water500,
  tabBarInactive:      Palette.slate600,
};

export const DarkColors: ColorTokens = {
  background:          Palette.water800,
  backgroundAlt:       Palette.water600,
  backgroundSecondary: Palette.water700,
  surface:             Palette.water600,
  surfaceAlt:          Palette.water700,

  primary:             Palette.water300,
  primaryLight:        Palette.water500,
  primaryDark:         Palette.water350,

  accent:              Palette.sand300,
  accentLight:         Palette.sand700,

  text:                Palette.water100,
  textSecondary:       Palette.slate400,
  textTertiary:        Palette.slate600,
  textOnPrimary:       Palette.water800, // Shallows is light, so button text goes dark
  timerText:           Palette.water100,

  border:              Palette.slate700,
  borderLight:         Palette.water600,

  shadow:              '#000000',

  error:               '#E05C4B',
  success:             '#4CAF78',
  warning:             '#E09B5A',

  tabBar:              Palette.water600,
  tabBarBorder:        Palette.slate700,
  tabBarActive:        Palette.water300,
  tabBarInactive:      Palette.slate600,
};

export type ThemeColors = ColorTokens;
export type Colors      = ColorTokens;
export type ColorScheme = 'light' | 'dark';