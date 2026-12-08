import { useState, useEffect, useCallback } from 'react';
import { Appearance, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LightColors, DarkColors, ColorScheme } from '@/constants/colors';
import { ThemeContext, ThemePreference } from '@/hooks/use-theme';

const THEME_KEY = 'tefillah_theme_preference';

// Only an explicit 'dark' from the OS counts as dark. Android can report
// null/'unspecified' (some phone skins, older WebViews), which used to leak
// through as a non-light value.
function readSystemScheme(): ColorScheme {
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
}

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [systemScheme, setSystemScheme] = useState<ColorScheme>(readSystemScheme);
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

  // Follow the phone's setting live, and re-read it whenever the app comes
  // back to the foreground: Android doesn't always deliver the change event
  // if the mode was switched while the app was in the background.
  useEffect(() => {
    const appearanceSub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(colorScheme === 'dark' ? 'dark' : 'light');
    });
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setSystemScheme(readSystemScheme());
    });
    return () => {
      appearanceSub.remove();
      appStateSub.remove();
    };
  }, []);

  const setTheme = useCallback(async (pref: ThemePreference) => {
    setPreference(pref);
    if (pref === 'system') setSystemScheme(readSystemScheme());
    await AsyncStorage.setItem(THEME_KEY, pref);
  }, []);

  const scheme: ColorScheme = preference === 'system' ? systemScheme : preference;
  const colors = scheme === 'dark' ? DarkColors : LightColors;

  return (
    <ThemeContext.Provider value={{ colors, scheme, systemScheme, preference, setTheme, loaded }}>
      {children}
    </ThemeContext.Provider>
  );
}
