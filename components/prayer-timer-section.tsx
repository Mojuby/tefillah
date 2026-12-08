import { useRef, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
import { Measured } from '@/components/ui/measured';
import { InnerRoomScene, INNER_ROOM_DOOR } from '@/components/illustrations';
import { ThemeColors, Spacing, Radius, FontSize, FontWeight } from '@/constants/theme';

interface Props {
  colors: ThemeColors;
  elapsed: number;
  isRunning: boolean;
  saving: boolean;
  screenState: 'idle' | 'running' | 'summary';
  onStart: () => void;
  onStop: () => void;
  onReset: () => void;
  lastSessionDuration?: number;
  /** Whether the person has already prayed today, and their streak in days. */
  prayedToday?: boolean;
  streak?: number;
}

function formatElapsed(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (s === 0) return `${m} min`;
  return `${m}m ${s}s`;
}

export function PrayerTimerSection({
  colors,
  elapsed,
  isRunning,
  saving,
  screenState,
  onStart,
  onStop,
  onReset,
  lastSessionDuration,
  prayedToday = false,
  streak = 0,
}: Props) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  useEffect(() => {
    if (isRunning) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.04,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isRunning, pulseAnim]);

  const styles = makeStyles(colors);
  const label = screenState === 'running' ? 'In prayer' : screenState === 'summary' ? 'Session saved' : 'Ready when you are';

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* The inner room: "go into your room, close the door and pray" (Matthew 6:6).
          The timer sits in the doorway. */}
      <Measured style={styles.hero}>
        {(w) => {
          const h = Math.round((w * 300) / 360);
          const doorTop = h * INNER_ROOM_DOOR.top;
          const doorLeft = w * INNER_ROOM_DOOR.left;
          const doorWidth = w * (INNER_ROOM_DOOR.right - INNER_ROOM_DOOR.left);
          return (
            <View style={{ width: w, height: h }}>
              <InnerRoomScene width={w} height={h} glowing={isRunning} />
              <Animated.View
                style={{ position: 'absolute', top: doorTop + h * 0.13, left: doorLeft, width: doorWidth, alignItems: 'center', transform: [{ scale: pulseAnim }] }}
              >
                <Text style={styles.timerText}>{formatElapsed(elapsed)}</Text>
                <Text style={styles.timerLabel}>{label}</Text>
              </Animated.View>
            </View>
          );
        }}
      </Measured>

      {screenState === 'summary' && lastSessionDuration !== undefined && (
        <View style={styles.summaryBadge}>
          <Text style={styles.summaryText}>{formatDuration(lastSessionDuration)} of prayer recorded</Text>
        </View>
      )}

      <View style={styles.buttonContainer}>
        {screenState === 'idle' && (
          <>
            <TouchableOpacity style={styles.startButton} onPress={onStart}>
              <Text style={styles.startButtonText}>{prayedToday ? 'Keep the fire burning' : 'Start praying'}</Text>
            </TouchableOpacity>
            <Text style={styles.hint}>
              {prayedToday
                ? streak > 1
                  ? `You've prayed today, ${streak} days in a row. Come back any time.`
                  : "You've prayed today. Come back any time."
                : streak > 0
                  ? `Pray today to keep your ${streak}-day streak alight.`
                  : 'Go into your room, close the door, and pray.'}
            </Text>
          </>
        )}
        {screenState === 'running' && (
          <TouchableOpacity style={[styles.stopButton, saving && styles.disabledButton]} onPress={onStop} disabled={saving}>
            {saving ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.stopButtonText}>Amen, finish and save</Text>}
          </TouchableOpacity>
        )}
        {screenState === 'summary' && (
          <TouchableOpacity style={styles.startButton} onPress={onReset}>
            <Text style={styles.startButtonText}>Pray again</Text>
          </TouchableOpacity>
        )}
      </View>
    </Animated.View>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      paddingHorizontal: Spacing.lg,
    },
    hero: {
      borderRadius: Radius.xxl,
      overflow: 'hidden',
      marginBottom: Spacing.lg,
      backgroundColor: '#0F4C55',
    },
    timerText: {
      fontSize: 40,
      fontWeight: FontWeight.bold,
      color: '#0A363D',
      fontVariant: ['tabular-nums'] as any,
      letterSpacing: 0.5,
    },
    timerLabel: {
      fontSize: FontSize.xs,
      color: '#0A363D',
      opacity: 0.75,
      marginTop: 2,
      fontWeight: FontWeight.semibold,
    },
    summaryBadge: {
      alignSelf: 'center',
      backgroundColor: colors.accentLight,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      borderRadius: Radius.full,
      marginBottom: Spacing.lg,
    },
    summaryText: {
      fontSize: FontSize.sm,
      color: colors.text,
      fontWeight: FontWeight.semibold,
    },
    buttonContainer: {
      width: '100%',
    },
    startButton: {
      backgroundColor: colors.primary,
      paddingVertical: 18,
      borderRadius: Radius.full,
      alignItems: 'center',
    },
    startButtonText: {
      color: colors.textOnPrimary,
      fontSize: FontSize.lg,
      fontWeight: FontWeight.semibold,
    },
    stopButton: {
      backgroundColor: colors.surface,
      paddingVertical: 18,
      borderRadius: Radius.full,
      alignItems: 'center',
      borderWidth: 1.5,
      borderColor: colors.primary,
    },
    stopButtonText: {
      color: colors.primary,
      fontSize: FontSize.lg,
      fontWeight: FontWeight.semibold,
    },
    disabledButton: { opacity: 0.6 },
    hint: {
      textAlign: 'center',
      fontSize: FontSize.sm,
      color: colors.textSecondary,
      marginTop: Spacing.sm,
    },
  });
}
