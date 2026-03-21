import { useState, useEffect, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LightColors, DarkColors, ColorScheme } from '@/constants/colors';
import { ThemeContext, ThemePreference } from '@/hooks/use-theme';

const THEME_KEY = 'tefillah_theme_preference';

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = (useColorScheme() as ColorScheme) ?? 'light';
  const [preference, setPreference] = useState<ThemePreference>('system');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then((saved) => {
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        setPreference(saved);
      }
      setLoaded(true);
    });
  }, []);

  const setTheme = useCallback(async (pref: ThemePreference) => {
    setPreference(pref);
    await AsyncStorage.setItem(THEME_KEY, pref);
  }, []);

  const scheme: ColorScheme =
    preference === 'system' ? systemScheme : preference;

  const colors = scheme === 'dark' ? DarkColors : LightColors;

  return (
    <ThemeContext.Provider value={{ colors, scheme, preference, setTheme, loaded }}>
      {children}
    </ThemeContext.Provider>
  );
}