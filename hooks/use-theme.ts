import { createContext, useContext } from 'react';
import { ColorTokens, ColorScheme } from '@/constants/colors';

export type ThemePreference = 'light' | 'dark' | 'system';

interface ThemeContextValue {
  colors: ColorTokens;
  scheme: ColorScheme;
  preference: ThemePreference;
  setTheme: (pref: ThemePreference) => Promise<void>;
  loaded: boolean;
}

export const ThemeContext = createContext<ThemeContextValue>({
  colors: {} as ColorTokens,
  scheme: 'light',
  preference: 'system',
  setTheme: async () => {},
  loaded: false,
});

export function useTheme() {
  return useContext(ThemeContext);
}