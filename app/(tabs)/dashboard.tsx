import {
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
import { Ionicons } from '@expo/vector-icons';
import { Measured } from '@/components/ui/measured';
import { WeekLamps } from '@/components/week-lamps';
import { StillWatersScene } from '@/components/illustrations';
import { useAuth } from '@/hooks/use-auth';
import { useProfile } from '@/hooks/use-profile';
import { DEVICE_TIMEZONE } from '@/utils/date';
import { useTheme } from '@/hooks/use-theme';
import { useWeeklyPrayerData } from '@/hooks/use-weekly-prayer-data';
import { ColorTokens } from '@/constants/colors';
import { Spacing, Radius, Shadow, Layout } from '@/constants/spacing';
import { FontSize, FontWeight, TextStyle } from '@/constants/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function StatTile({ value, label, icon, tint, colors }: { value: string | number; label: string; icon: keyof typeof Ionicons.glyphMap; tint: string; colors: ColorTokens }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface, borderRadius: Radius.xl, padding: Spacing.lg, ...Shadow.md, shadowColor: colors.shadow, shadowOpacity: 0.08 }}>
      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: `${tint}22`, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md }}>
        <Ionicons name={icon} size={17} color={tint} />
      </View>
      <Text style={{ fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: colors.text }}>{value}</Text>
      <Text style={{ fontSize: FontSize.xs, color: colors.textTertiary, marginTop: 2 }}>{label}</Text>
    </View>
  );
}

function encouragement(daysActive: number, streak: number): string {
  if (daysActive === 0) return 'Your lamps are ready. Light the first one today.';
  if (streak >= 3) return `${streak} days in a row. Keep the flame going.`;
  if (daysActive >= 5) return 'A faithful week. Well done.';
  return 'Every lamp is a moment you made room for God.';
}

export default function DashboardScreen() {
  const { session } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const userId = session?.user?.id;
  const { profile } = useProfile(userId);
  const { days, summary, loading, error, refetch } = useWeeklyPrayerData(userId, 0, profile?.timezone ?? DEVICE_TIMEZONE);

  const hasActivity = summary.totalMinutes > 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: Layout.screenPaddingH, paddingTop: insets.top + Spacing.xl, paddingBottom: Spacing.xxxl }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={{ ...TextStyle.display, color: colors.text }}>Your week</Text>
      <Text style={{ fontSize: FontSize.md, color: colors.textSecondary, marginTop: 4, marginBottom: Spacing.xl }}>
        A lamp is lit for each day you pray
      </Text>

      {loading ? (
        <View style={{ paddingTop: 60, alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={{ paddingTop: 60, alignItems: 'center', gap: Spacing.md }}>
          <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.semibold, color: colors.text }}>Failed to load dashboard.</Text>
          <Text style={{ fontSize: FontSize.md, color: colors.textTertiary, textAlign: 'center' }}>{error}</Text>
          <TouchableOpacity style={{ backgroundColor: colors.primary, paddingVertical: 14, paddingHorizontal: 32, borderRadius: Radius.md }} onPress={refetch}>
            <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={{ backgroundColor: colors.surface, borderRadius: Radius.xxl, padding: Spacing.lg, marginBottom: Spacing.lg, ...Shadow.md, shadowColor: colors.shadow, shadowOpacity: 0.08 }}>
            <Text style={{ fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: colors.text, marginBottom: Spacing.md }}>
              {summary.daysActive} of 7 lamps lit
            </Text>
            <WeekLamps days={days} />
            <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary, marginTop: Spacing.md, lineHeight: 20 }}>
              {encouragement(summary.daysActive, summary.currentStreak)}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.xl }}>
            <StatTile value={summary.totalMinutes} label="Minutes" icon="time-outline" tint={colors.primary} colors={colors} />
            <StatTile value={summary.currentStreak} label="Day streak" icon="flame-outline" tint={colors.accent} colors={colors} />
            <StatTile value={summary.daysActive} label="Days" icon="calendar-outline" tint={colors.primary} colors={colors} />
          </View>

          {!hasActivity && (
            <Measured style={{ borderRadius: Radius.xxl, overflow: 'hidden' }}>
              {(w) => <StillWatersScene width={w} />}
            </Measured>
          )}
        </>
      )}
    </ScrollView>
  );
}