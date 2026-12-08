import { View, StyleSheet } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { ThemeColors, Spacing, Radius, FontSize, FontWeight } from '@/constants/theme';
import { useWeeklyPrayerData } from '@/hooks/use-weekly-prayer-data';
import { WeekLamps } from '@/components/week-lamps';

interface Props {
  colors: ThemeColors;
  userId: string | undefined;
  refreshKey?: number;
  timezone?: string;
}

export function WeeklyJourneyCard({ colors, userId, refreshKey = 0, timezone }: Props) {
  const { summary, days, loading } = useWeeklyPrayerData(userId, refreshKey, timezone);

  const styles = makeStyles(colors);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>This week</Text>
        {!loading && (
          <Text style={styles.totalBadge}>
            {summary.totalMinutes} min total
          </Text>
        )}
      </View>

      <View style={{ marginBottom: Spacing.md }}>
        <WeekLamps days={days} lampSize={34} />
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
      borderRadius: Radius.xxl,
      padding: Spacing.lg,
      marginHorizontal: Spacing.lg,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
      elevation: 3,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.lg,
    },
    cardTitle: {
      fontSize: FontSize.lg,
      fontWeight: FontWeight.bold,
      color: colors.text,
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