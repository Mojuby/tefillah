import { useEffect, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { ThemeColors, Spacing, Radius, FontSize, FontWeight } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { PrayerSession } from '@/types/prayer';

interface Props {
  colors: ThemeColors;
  userId: string | undefined;
  onViewAll: () => void;
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s === 0 ? `${m} min` : `${m}m ${s}s`;
}

function formatSessionTime(isoString: string): string {
  const date = new Date(isoString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const isToday = date.toDateString() === today.toDateString();
  const isYesterday = date.toDateString() === yesterday.toDateString();

  const timeStr = date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (isToday) return `Today, ${timeStr}`;
  if (isYesterday) return `Yesterday, ${timeStr}`;
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' }) + `, ${timeStr}`;
}

export function RecentSessionsPreview({ colors, userId, onViewAll }: Props) {
  const [sessions, setSessions] = useState<PrayerSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    supabase
      .from('prayer_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(3)
      .then(({ data }) => {
        setSessions(data ?? []);
        setLoading(false);
      });
  }, [userId]);

  const styles = makeStyles(colors);

  if (loading) {
    return (
      <View style={[styles.card, { alignItems: 'center', paddingVertical: Spacing.xl }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (sessions.length === 0) return null;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>Recent Sessions</Text>
        <TouchableOpacity onPress={onViewAll}>
          <Text style={styles.viewAll}>View all</Text>
        </TouchableOpacity>
      </View>

      {sessions.map((session, index) => (
        <View
          key={session.id}
          style={[
            styles.sessionRow,
            index === sessions.length - 1 && { borderBottomWidth: 0 },
          ]}
        >
          <View style={styles.sessionDot} />
          <View style={styles.sessionInfo}>
            <Text style={styles.sessionDuration}>
              {formatDuration(session.duration)}
            </Text>
            <Text style={styles.sessionTime}>
              {formatSessionTime(session.start_time)}
            </Text>
          </View>
        </View>
      ))}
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
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 1,
      shadowRadius: 12,
      elevation: 4,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.md,
    },
    cardTitle: {
      fontSize: FontSize.xs,
      fontWeight: FontWeight.semibold,
      color: colors.primary,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
    },
    viewAll: {
      fontSize: FontSize.sm,
      color: colors.primaryLight,
      fontWeight: FontWeight.medium,
    },
    sessionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: Spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      gap: Spacing.md,
    },
    sessionDot: {
      width: 8,
      height: 8,
      borderRadius: Radius.full,
      backgroundColor: colors.accent,
    },
    sessionInfo: { flex: 1 },
    sessionDuration: {
      fontSize: FontSize.md,
      fontWeight: FontWeight.semibold,
      color: colors.text,
    },
    sessionTime: {
      fontSize: FontSize.sm,
      color: colors.textTertiary,
      marginTop: 1,
    },
  });
}