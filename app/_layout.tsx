import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { View, ActivityIndicator, Text } from 'react-native';
import { useFonts } from 'expo-font';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import ThemeProvider from '@/components/theme-provider';
import { FontAssets } from '@/constants/fonts';
import { isSupabaseConfigured } from '@/lib/supabase';
import { takePendingInvite } from '@/utils/pending-invite';

// Routes reachable without a session.
const PUBLIC_ROUTES = ['(auth)', 'index', 'join', 'reset-password', 'legal'];

function RootNavigator() {
  const { session, loading } = useAuth();
  const { scheme } = useTheme();
  // If a font fails to load, carry on with system fonts rather than block the app.
  const [fontsLoaded, fontError] = useFonts(FontAssets);
  const fontsReady = fontsLoaded || !!fontError;
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const top = segments[0] as string | undefined;
    const isPublic = !top || PUBLIC_ROUTES.includes(top);

    if (!session && !isPublic) {
      router.replace('/(auth)/welcome');
    } else if (session && top === '(auth)') {
      // Just signed in. If they arrived via an invite link, finish joining.
      takePendingInvite().then((token) => {
        router.replace(token ? `/join/${token}` : '/(tabs)/prayer');
      });
    }
  }, [session, loading, segments, router]);

  if (loading || !fontsReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <>
      {/* Status bar icons follow the app's theme (which can differ from the phone's). */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="circle/[id]" />
        <Stack.Screen name="join/[token]" />
        <Stack.Screen name="reset-password" />
        <Stack.Screen name="profile/edit" />
        <Stack.Screen name="settings/index" />
        <Stack.Screen name="settings/reminders/index" />
        <Stack.Screen name="settings/reminders/new" />
        <Stack.Screen name="settings/reminders/edit/[id]" />
        <Stack.Screen name="donate" />
        <Stack.Screen name="legal/[doc]" />
      </Stack>
    </>
  );
}

function MissingConfigScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 8, textAlign: 'center' }}>
        App not configured
      </Text>
      <Text style={{ fontSize: 15, color: '#666', textAlign: 'center' }}>
        This build is missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY.
        Set them in .env for local runs and as EAS environment variables for store builds.
      </Text>
    </View>
  );
}

export default function RootLayout() {
  if (!isSupabaseConfigured) return <MissingConfigScreen />;

  return (
    // The app is edge-to-edge on Android, so the keyboard controller is told
    // the system bars are translucent and leaves the layout edge-to-edge.
    <KeyboardProvider statusBarTranslucent navigationBarTranslucent preserveEdgeToEdge>
      <ThemeProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </ThemeProvider>
    </KeyboardProvider>
  );
}
