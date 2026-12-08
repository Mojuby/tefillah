import { useRef, useEffect, useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
  Alert,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/hooks/use-auth';
import { useProfile } from '@/hooks/use-profile';
import { DEVICE_TIMEZONE } from '@/utils/date';
import { useTheme } from '@/hooks/use-theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePrayerTimer } from '@/hooks/use-prayer-timer';
import { savePrayerSession } from '@/services/prayer';
import { PrayerSession } from '@/types/prayer';
import { Spacing, Radius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { DailyInspirationCard } from '@/components/daily-inspiration-card';
import { WeeklyJourneyCard } from '@/components/weekly-journey-card';
import { useWeeklyPrayerData } from '@/hooks/use-weekly-prayer-data';
import { PrayerTimerSection } from '@/components/prayer-timer-section';
import { RecentSessionsPreview } from '@/components/recent-sessions-preview';

type ScreenState = 'idle' | 'running' | 'summary';

function getGreeting(name: string | null): string {
  const hour = new Date().getHours();
  const firstName = name?.split(' ')[0] ?? null;
  const suffix = firstName ? `, ${firstName}` : '';
  if (hour < 12) return `Good morning${suffix}`;
  if (hour < 17) return `Good afternoon${suffix}`;
  return `Good evening${suffix}`;
}

function getSubtext(screenState: ScreenState): string {
  if (screenState === 'running') return 'You are in prayer. Be still.';
  if (screenState === 'summary') return 'Well kept. Your time with God is saved.';
  const hour = new Date().getHours();
  if (hour < 12) return 'Start your day in prayer.';
  if (hour < 17) return 'Pause and turn your heart toward God.';
  return 'End your day in His presence.';
}

export default function PrayerScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const userId = session?.user?.id;
  const { profile } = useProfile(userId);
  const displayName = profile?.display_name ?? null;
  const timezone = profile?.timezone ?? DEVICE_TIMEZONE;

  const { isRunning, elapsed, start, stop, reset } = usePrayerTimer();
  const [screenState, setScreenState] = useState<ScreenState>('idle');
  const [saving, setSaving] = useState(false);
  const [lastSession, setLastSession] = useState<PrayerSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshSessions, setRefreshSessions] = useState(0);
  const { days: weekDays, summary: weekSummary } = useWeeklyPrayerData(userId, refreshSessions, timezone);
  const prayedToday = weekDays.some((d) => d.isToday && d.minutes > 0);

  // Entrance animations
  const headerAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.stagger(150, [
      Animated.timing(headerAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(contentAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
    ]).start();
  }, [contentAnim, headerAnim]);

  const handleStart = () => {
    setError(null);
    setLastSession(null);
    start();
    setScreenState('running');
  };

  const handleStop = async () => {
    const result = stop();
    if (!result) {
      setError('Could not stop session.');
      return;
    }
    if (result.duration < 90) {
      Alert.alert(
        'Too short',
        'Sessions must be at least 1 minute 30 seconds to be saved.'
      );
      reset();
      setScreenState('idle');
      return;
    }
    if (!userId) {
      setError('You must be signed in to save a session.');
      return;
    }
    setSaving(true);
    const { data, error: saveError } = await savePrayerSession({
      user_id: userId,
      start_time: result.startTime,
      end_time: result.endTime,
      duration: result.duration,
    });
    setSaving(false);
    if (saveError) {
      setError(saveError);
      return;
    }
    setLastSession(data);
    setScreenState('summary');
    setRefreshSessions((prev) => prev + 1);
  };

  const handleReset = () => {
    reset();
    setLastSession(null);
    setError(null);
    setScreenState('idle');
  };

  const styles = makeStyles(colors);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.xl }]}
        showsVerticalScrollIndicator={true}
      >
        {/* Header */}
        <Animated.View
          style={[
            styles.header,
            {
              opacity: headerAnim,
              transform: [
                {
                  translateY: headerAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-12, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>{getGreeting(displayName)}</Text>
            <Text style={styles.subtext}>{getSubtext(screenState)}</Text>
          </View>

          <TouchableOpacity
            style={styles.donateButton}
            onPress={() => router.push('/donate' as any)}
          >
            <Ionicons
              name="heart-outline"
              size={22}
              color={colors.accent}
            />
          </TouchableOpacity>
        </Animated.View>

        {/* Main content */}      
        <Animated.View
          style={{
            opacity: contentAnim,
            transform: [
              {
                translateY: contentAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [24, 0],
                }),
              },
            ],
          }}
        >
          {/* Error */}
          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}


          {/* Prayer Timer */}
          <View style={styles.section}>
            <PrayerTimerSection
              colors={colors}
              elapsed={elapsed}
              isRunning={isRunning}
              saving={saving}
              screenState={screenState}
              onStart={handleStart}
              onStop={handleStop}
              onReset={handleReset}
              lastSessionDuration={lastSession?.duration}
              prayedToday={prayedToday}
              streak={weekSummary.currentStreak}
            />
          </View>

          {/* Daily Inspiration */}
          {screenState !== 'running' && (
            <View style={styles.section}>
              <DailyInspirationCard colors={colors} />
            </View>
          )}

          {/* Weekly Journey */}
          {screenState !== 'running' && (
            <View style={styles.section}>
              <WeeklyJourneyCard colors={colors} userId={userId} refreshKey={refreshSessions} timezone={timezone} />
            </View>
          )}

          {/* Recent Sessions */}
          {screenState !== 'running' && (
            <View style={styles.section}>
              <RecentSessionsPreview
                key={refreshSessions}
                colors={colors}
                userId={userId}
                onViewAll={() => router.push('/(tabs)/dashboard' as any)}
              />
            </View>
          )}

          <View style={styles.bottomPadding} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

function makeStyles(colors: ReturnType<typeof useTheme>['colors']) {
  return StyleSheet.create({
    root: { flex: 1 },
    scroll: { flex: 1 },
    content: {
      paddingBottom: 32,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.lg,
      marginBottom: Spacing.lg,
    },
    headerLeft: { flex: 1 },
    greeting: {
      fontSize: FontSize.xxxl,
      fontWeight: FontWeight.bold,
      color: colors.text,
      marginBottom: 4,
    },
    subtext: {
      fontSize: FontSize.md,
      color: colors.textSecondary,
      lineHeight: 22,
    },
    donateButton: {
      width: 40,
      height: 40,
      borderRadius: Radius.full,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: Spacing.md,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.5,
      shadowRadius: 4,
      elevation: 2,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    section: {
      marginBottom: Spacing.lg,
    },
    errorContainer: {
      backgroundColor: `${colors.error}15`,
      borderRadius: Radius.md,
      padding: Spacing.md,
      marginHorizontal: Spacing.lg,
      marginBottom: Spacing.md,
      borderWidth: 1,
      borderColor: `${colors.error}30`,
    },
    errorText: {
      color: colors.error,
      fontSize: FontSize.sm,
      textAlign: 'center',
    },
    bottomPadding: { height: Spacing.xxl },
  });
}