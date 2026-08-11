import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { View, ActivityIndicator } from 'react-native';
import ThemeProvider from '@/components/theme-provider';

export default function RootLayout() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
  if (loading) return;

  const publicRoutes = ['(auth)', 'index'];
  const isPublic = publicRoutes.includes(segments[0]);

  if (!session && !isPublic) {
    router.replace('/(auth)/welcome');
  } else if (session && segments[0] === '(auth)') {
    router.replace('/(tabs)/prayer');
  }
}, [session, loading, segments, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
  <ThemeProvider>
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="circle/[id]" />
      <Stack.Screen name="join/[token]" />
      <Stack.Screen name="profile/edit" />
      <Stack.Screen name="settings/index" />
      <Stack.Screen name="settings/reminders/index" />
      <Stack.Screen name="settings/reminders/new" />
      <Stack.Screen name="settings/reminders/edit/[id]" />
      <Stack.Screen name="donate/index" />
      <Stack.Screen name="donate/payment" />
      <Stack.Screen name="donate/success" />
    </Stack>
  </ThemeProvider>
);
}