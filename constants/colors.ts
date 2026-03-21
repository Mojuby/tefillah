export const Palette = {
  sage50:  '#F2F6F3',
  sage100: '#E4EDE6',
  sage200: '#C4D9C8',
  sage300: '#9DC0A3',
  sage400: '#6EA37A',
  sage500: '#4A8757',
  sage600: '#3A6D45',
  sage700: '#2C5434',

  peach50:  '#FEF6F0',
  peach100: '#FDEADB',
  peach200: '#FAD0B0',
  peach300: '#F5B07E',
  peach400: '#EE8E50',
  peach500: '#E5722A',

  white:   '#FFFFFF',
  gray50:  '#F9F9F8',
  gray100: '#F2F1EF',
  gray200: '#E5E3DF',
  gray300: '#CCCAC5',
  gray400: '#A8A49D',
  gray500: '#7D7971',
  gray600: '#5C5852',
  gray700: '#3D3A36',
  gray800: '#252320',
  gray900: '#131210',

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
  background:          Palette.sage50,
  backgroundAlt:       Palette.gray50,
  backgroundSecondary: Palette.sage100,
  surface:             Palette.white,
  surfaceAlt:          Palette.gray100,

  primary:             Palette.sage500,
  primaryLight:        Palette.sage100,
  primaryDark:         Palette.sage700,

  accent:              Palette.peach400,
  accentLight:         Palette.peach100,

  text:                Palette.gray800,
  textSecondary:       Palette.gray500,
  textTertiary:        Palette.gray400,
  textOnPrimary:       Palette.white,
  timerText:           Palette.gray800,

  border:              Palette.gray200,
  borderLight:         Palette.gray100,

  shadow:              Palette.gray900,

  error:               Palette.error,
  success:             Palette.success,
  warning:             Palette.warning,

  tabBar:              Palette.white,
  tabBarBorder:        Palette.gray200,
  tabBarActive:        Palette.sage500,
  tabBarInactive:      Palette.gray400,
};

export const DarkColors: ColorTokens = {
  background:          Palette.gray900,
  backgroundAlt:       Palette.gray800,
  backgroundSecondary: Palette.gray700,
  surface:             Palette.gray800,
  surfaceAlt:          Palette.gray700,

  primary:             Palette.sage400,
  primaryLight:        Palette.sage700,
  primaryDark:         Palette.sage300,

  accent:              Palette.peach300,
  accentLight:         Palette.peach500,

  text:                Palette.gray50,
  textSecondary:       Palette.gray400,
  textTertiary:        Palette.gray500,
  textOnPrimary:       Palette.white,
  timerText:           Palette.gray50,

  border:              Palette.gray700,
  borderLight:         Palette.gray800,

  shadow:              Palette.gray900,

  error:               '#E05C4B',
  success:             '#4CAF78',
  warning:             '#E09B5A',

  tabBar:              Palette.gray800,
  tabBarBorder:        Palette.gray700,
  tabBarActive:        Palette.sage400,
  tabBarInactive:      Palette.gray500,
};

export type ThemeColors = ColorTokens;
export type Colors      = ColorTokens;
export type ColorScheme = 'light' | 'dark';