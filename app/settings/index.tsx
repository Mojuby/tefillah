import { useState } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, Linking } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme, ThemePreference } from '@/hooks/use-theme';
import { ColorTokens } from '@/constants/colors';
import { Spacing, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function SettingsRow({ label, onPress, destructive, colors }: { label: string; onPress: () => void; destructive?: boolean; colors: ColorTokens }) {
  return (
    <TouchableOpacity
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.borderLight }}
      onPress={onPress}
    >
      <Text style={{ fontSize: FontSize.md, color: destructive ? colors.error : colors.text }}>{label}</Text>
      {!destructive && <Text style={{ fontSize: 20, color: colors.textTertiary }}>›</Text>}
    </TouchableOpacity>
  );
}

function SectionHeader({ title, colors }: { title: string; colors: ColorTokens }) {
  return (
    <Text style={{ fontSize: FontSize.xs, fontWeight: FontWeight.semibold, color: colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: Spacing.sm, marginTop: Spacing.sm }}>
      {title}
    </Text>
  );
}

function AppearanceRow({ label, hint, selected, onPress, colors }: { label: string; hint?: string; value: ThemePreference; selected: boolean; onPress: () => void; colors: ColorTokens }) {
  return (
    <TouchableOpacity
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.borderLight }}
      onPress={onPress}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: FontSize.md, color: colors.text }}>{label}</Text>
        {hint ? <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary, marginTop: 2 }}>{hint}</Text> : null}
      </View>
      {selected && <Text style={{ fontSize: 18, color: colors.primary }}>✓</Text>}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { signOut, deleteAccount } = useAuth();
  const [deleting, setDeleting] = useState(false);
  const { colors, preference, setTheme, systemScheme } = useTheme();
  const insets = useSafeAreaInsets();

  const handleSignOut = async () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          const { error } = await signOut();
          if (error) Alert.alert('Error', error.message);
        },
      },
    ]);
  };

  // Google Play requires in-app account deletion for apps with sign-up.
  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete account?',
      'This permanently deletes your account, prayer history, goals, reminders and circle memberships. Circles you own are handed to the longest-standing member. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Are you sure?', 'Your data will be deleted immediately.', [
              { text: 'Keep my account', style: 'cancel' },
              {
                text: 'Delete forever',
                style: 'destructive',
                onPress: async () => {
                  setDeleting(true);
                  const { error } = await deleteAccount();
                  setDeleting(false);
                  if (error) Alert.alert('Could not delete account', error);
                },
              },
            ]),
        },
      ]
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: Layout.screenPaddingH, paddingTop: insets.top + Spacing.xl, paddingBottom: insets.bottom + Spacing.xxxl }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity style={{ marginBottom: Spacing.lg }} onPress={() => router.back()}>
        <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>← Back</Text>
      </TouchableOpacity>

      <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.xxl }}>Settings</Text>

      <SectionHeader title="Account" colors={colors} />
      <View style={{ marginBottom: Spacing.xl, borderTopWidth: 1, borderTopColor: colors.borderLight }}>
        <SettingsRow label="Edit profile" onPress={() => router.push('/profile/edit' as any)} colors={colors} />
      </View>

      <SectionHeader title="Appearance" colors={colors} />
      <View style={{ marginBottom: Spacing.xl, borderTopWidth: 1, borderTopColor: colors.borderLight }}>
        <AppearanceRow label="Light" value="light" selected={preference === 'light'} onPress={() => setTheme('light')} colors={colors} />
        <AppearanceRow label="Dark" value="dark" selected={preference === 'dark'} onPress={() => setTheme('dark')} colors={colors} />
        <AppearanceRow label="System default" hint={`Your phone is set to ${systemScheme} mode`} value="system" selected={preference === 'system'} onPress={() => setTheme('system')} colors={colors} />
      </View>

      <SectionHeader title="Notifications" colors={colors} />
      <View style={{ marginBottom: Spacing.xl, borderTopWidth: 1, borderTopColor: colors.borderLight }}>
        <SettingsRow label="Prayer reminders" onPress={() => router.push('/settings/reminders' as any)} colors={colors} />
      </View>

      <SectionHeader title="Legal" colors={colors} />
      <View style={{ marginBottom: Spacing.xl, borderTopWidth: 1, borderTopColor: colors.borderLight }}>
        <SettingsRow label="Privacy policy" onPress={() => router.push('/legal/privacy' as any)} colors={colors} />
        <SettingsRow label="Terms of service" onPress={() => router.push('/legal/terms' as any)} colors={colors} />
      </View>

      <SectionHeader title="Support" colors={colors} />
      <View style={{ marginBottom: Spacing.xl, borderTopWidth: 1, borderTopColor: colors.borderLight }}>
        <SettingsRow
          label="Contact support"
          onPress={() => Linking.openURL('mailto:hello.prayerlife@gmail.com?subject=Tefillah%20Support').catch(() => Alert.alert('No email app', 'Email us at hello.prayerlife@gmail.com'))}
          colors={colors}
        />
      </View>

      <View style={{ borderTopWidth: 1, borderTopColor: colors.borderLight }}>
        <SettingsRow label="Sign out" onPress={handleSignOut} destructive colors={colors} />
        <SettingsRow
          label={deleting ? 'Deleting account…' : 'Delete account'}
          onPress={deleting ? () => {} : handleDeleteAccount}
          destructive
          colors={colors}
        />
      </View>
    </ScrollView>
  );
}