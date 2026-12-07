import { View, StyleSheet } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { ThemeColors, Spacing, Radius, FontSize, FontWeight } from '@/constants/theme';
import { useWeeklyPrayerData } from '@/hooks/use-weekly-prayer-data';

interface Props {
  colors: ThemeColors;
  userId: string | undefined;
  refreshKey?: number;
  timezone?: string;
}

export function WeeklyJourneyCard({ colors, userId, refreshKey = 0, timezone }: Props) {
  const { summary, days, loading } = useWeeklyPrayerData(userId, refreshKey, timezone);

  const styles = makeStyles(colors);
  const maxMinutes = Math.max(...days.map((d) => d.minutes), 1);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>This Week&apos;s Journey</Text>
        {!loading && (
          <Text style={styles.totalBadge}>
            {summary.totalMinutes} min total
          </Text>
        )}
      </View>

      <View style={styles.daysRow}>
        {days.map((day) => {
          const hasActivity = day.minutes > 0;
          const isToday = day.isToday;
          const intensity = hasActivity
            ? Math.max(0.25, day.minutes / maxMinutes)
            : 0;

          return (
            <View key={day.date} style={styles.dayColumn}>
              <View
                style={[
                  styles.dayDot,
                  {
                    backgroundColor: hasActivity ? colors.primary : colors.borderLight,
                    opacity: hasActivity ? intensity + 0.3 : 1,
                    borderWidth: isToday ? 2 : 0,
                    borderColor: colors.accent,
                  },
                ]}
              />
              <Text
                style={[
                  styles.dayLabel,
                  isToday && { color: colors.primary, fontWeight: FontWeight.semibold },
                ]}
              >
                {day.label.charAt(0)}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{summary.daysActive}</Text>
          <Text style={styles.summaryLabel}>Days active</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{summary.currentStreak}</Text>
          <Text style={styles.summaryLabel}>Day streak</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{summary.totalMinutes}</Text>
          <Text style={styles.summaryLabel}>Minutes</Text>
        </View>
      </View>
    </View>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: Radius.xl,
      padding: Spacing.lg,
      marginHorizontal: Spacing.lg,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 5,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.lg,
    },
    cardTitle: {
      fontSize: FontSize.xs,
      fontWeight: FontWeight.semibold,
      color: colors.primary,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
    },
    totalBadge: {
      fontSize: FontSize.xs,
      color: colors.textSecondary,
      backgroundColor: colors.backgroundSecondary,
      paddingHorizontal: Spacing.sm,
      paddingVertical: 3,
      borderRadius: Radius.full,
    },
    daysRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: Spacing.lg,
      paddingHorizontal: Spacing.xs,
    },
    dayColumn: {
      alignItems: 'center',
      gap: 6,
    },
    dayDot: {
      width: 28,
      height: 28,
      borderRadius: Radius.full,
    },
    dayLabel: {
      fontSize: FontSize.xs,
      color: colors.textTertiary,
      fontWeight: FontWeight.medium,
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingTop: Spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
    },
    summaryItem: {
      flex: 1,
      alignItems: 'center',
    },
    summaryValue: {
      fontSize: FontSize.xl,
      fontWeight: FontWeight.bold,
      color: colors.text,
      marginBottom: 2,
    },
    summaryLabel: {
      fontSize: FontSize.xs,
      color: colors.textTertiary,
    },
    divider: {
      width: 1,
      height: 32,
      backgroundColor: colors.borderLight,
    },
  });
}