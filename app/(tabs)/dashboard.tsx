import {
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useAuth } from '@/hooks/use-auth';
import { useProfile } from '@/hooks/use-profile';
import { DEVICE_TIMEZONE } from '@/utils/date';
import { useTheme } from '@/hooks/use-theme';
import { useWeeklyPrayerData, DayData } from '@/hooks/use-weekly-prayer-data';
import { ColorTokens } from '@/constants/colors';
import { Spacing, Radius, Shadow, Layout } from '@/constants/spacing';
import { FontSize, FontWeight, TextStyle } from '@/constants/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MAX_BAR_WIDTH = 200;

function WeeklyChart({ days, colors }: { days: DayData[]; colors: ColorTokens }) {
  const maxMinutes = Math.max(...days.map((d) => d.minutes), 1);

  return (
    <View style={{ gap: Spacing.lg }}>
      {days.map((day) => {
        const barWidth = (day.minutes / maxMinutes) * MAX_BAR_WIDTH;
        const isToday = day.isToday;
        return (
          <View key={day.date} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
            <Text style={{ width: 36, fontSize: FontSize.sm, color: isToday ? colors.text : colors.textTertiary, fontWeight: isToday ? FontWeight.bold : FontWeight.medium }}>
              {day.label}
            </Text>
            <View style={{ flex: 1, height: 10, backgroundColor: colors.backgroundSecondary, borderRadius: Radius.full, overflow: 'hidden' }}>
              {day.minutes > 0 && (
                <View style={{ height: 10, width: barWidth, backgroundColor: isToday ? colors.primary : colors.primaryLight, borderRadius: Radius.full }} />
              )}
            </View>
            <Text style={{ width: 52, fontSize: FontSize.xs, color: isToday ? colors.text : colors.textTertiary, textAlign: 'right', fontWeight: isToday ? FontWeight.semibold : FontWeight.regular }}>
              {day.minutes > 0 ? `${day.minutes}m` : '—'}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function SummaryCard({ value, label, colors }: { value: string | number; label: string; colors: ColorTokens }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface, borderRadius: Radius.lg, paddingVertical: Spacing.xl, paddingHorizontal: Spacing.md, alignItems: 'center', borderWidth: 1, borderColor: colors.borderLight, ...Shadow.sm, shadowColor: colors.shadow }}>
      <Text style={{ fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: 4 }}>{value}</Text>
      <Text style={{ fontSize: FontSize.xs, color: colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'center' }}>{label}</Text>
    </View>
  );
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
      <Text style={{ ...TextStyle.title, color: colors.text, marginBottom: Spacing.xl }}>This week</Text>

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
          <View style={{ flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.xxxl }}>
            <SummaryCard value={summary.totalMinutes} label={'Total\nminutes'} colors={colors} />
            <SummaryCard value={summary.currentStreak} label={'Day\nstreak'} colors={colors} />
            <SummaryCard value={summary.daysActive} label={'Days\nactive'} colors={colors} />
          </View>

          <View style={{ gap: Spacing.xl }}>
            <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.semibold, color: colors.text }}>Prayer by day</Text>
            {hasActivity ? (
              <WeeklyChart days={days} colors={colors} />
            ) : (
              <View style={{ paddingVertical: Spacing.xxxl, alignItems: 'center', gap: Spacing.sm }}>
                <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.semibold, color: colors.text }}>No sessions this week</Text>
                <Text style={{ fontSize: FontSize.md, color: colors.textTertiary, textAlign: 'center', lineHeight: 22 }}>
                  Start a prayer session and your activity will appear here.
                </Text>
              </View>
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}