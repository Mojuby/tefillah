import {
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { useProfile } from '@/hooks/use-profile';
import { usePrayerStats } from '@/hooks/use-prayer-stats';
import { DEVICE_TIMEZONE } from '@/utils/date';
import { ColorTokens } from '@/constants/colors';
import { Spacing, Radius, Shadow, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function getInitials(displayName: string | null, email: string | undefined): string {
  if (displayName) {
    const parts = displayName.trim().split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return displayName.slice(0, 2).toUpperCase();
  }
  if (email) return email.slice(0, 2).toUpperCase();
  return '??';
}

function StatCard({ value, label, colors }: { value: string | number; label: string; colors: ColorTokens }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface, borderRadius: Radius.lg, paddingVertical: Spacing.xl, paddingHorizontal: Spacing.sm, alignItems: 'center', borderWidth: 1, borderColor: colors.borderLight, ...Shadow.sm, shadowColor: colors.shadow }}>
      <Text style={{ fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: 4 }}>{value}</Text>
      <Text style={{ fontSize: FontSize.xs, color: colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'center' }}>{label}</Text>
    </View>
  );
}

function ActionRow({ label, onPress, destructive, colors }: { label: string; onPress: () => void; destructive?: boolean; colors: ColorTokens }) {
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

export default function MeScreen() {
  const router = useRouter();
  const { session, signOut } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const userId = session?.user?.id;
  const email = session?.user?.email;

  const { profile, loading: profileLoading, refetch } = useProfile(userId);
  const { stats, loading: statsLoading } = usePrayerStats(userId, profile?.timezone ?? DEVICE_TIMEZONE);

  useFocusEffect(useCallback(() => { refetch(); }, [refetch]));

  const loading = profileLoading || statsLoading;

  const handleSignOut = async () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out', style: 'destructive',
        onPress: async () => {
          const { error } = await signOut();
          if (error) Alert.alert('Error', error.message);
        },
      },
    ]);
  };

  const initials = getInitials(profile?.display_name ?? null, email);
  const displayName = profile?.display_name ?? 'No name set';
  const location = profile?.country_name && profile?.state_name
    ? `${profile.state_name}, ${profile.country_name}`
    : profile?.country_name ?? 'Location not set';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: Layout.screenPaddingH, paddingTop: insets.top + Spacing.xl, paddingBottom: Spacing.xxxl }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xxl }}>
        <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text }}>Me</Text>
        <TouchableOpacity
          style={{ width: 40, height: 40, borderRadius: Radius.full, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.borderLight }}
          onPress={() => router.push('/settings' as any)}
        >
          <Ionicons name="settings-outline" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Avatar + identity */}
      <View style={{ alignItems: 'center', marginBottom: Spacing.xxl }}>
        <View style={{ width: 80, height: 80, borderRadius: Radius.full, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md }}>
          <Text style={{ fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: colors.textOnPrimary }}>{initials}</Text>
        </View>
        <Text style={{ fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: 4 }}>{displayName}</Text>
        <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary, marginBottom: Spacing.md }}>{email}</Text>
        <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary, marginBottom: 2 }}>📍 {location}</Text>
        <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary }}>🕐 {profile?.timezone ?? 'UTC'}</Text>
      </View>

      {/* Stats or loader */}
      {loading ? (
        <View style={{ paddingVertical: Spacing.xxl, alignItems: 'center' }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.xxl }}>
            <StatCard value={stats.totalMinutes} label={'Total\nminutes'} colors={colors} />
            <StatCard value={stats.currentStreak} label={'Day\nstreak'} colors={colors} />
            <StatCard value={stats.totalSessions} label={'Sessions\ncompleted'} colors={colors} />
          </View>

          <View style={{ marginBottom: Spacing.xl }}>
            <Text style={{ fontSize: FontSize.xs, fontWeight: FontWeight.semibold, color: colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: Spacing.sm }}>
              Account
            </Text>
            <ActionRow label="Edit profile" onPress={() => router.push('/profile/edit' as any)} colors={colors} />
          </View>

          <View>
            <ActionRow label="Sign out" onPress={handleSignOut} destructive colors={colors} />
          </View>
        </>
      )}
    </ScrollView>
  );
}