import { useRef, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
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

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* Timer display */}
      <Animated.View
        style={[styles.timerRing, { transform: [{ scale: pulseAnim }] }]}
      >
        <View
          style={[
            styles.timerRingInner,
            isRunning && { borderColor: colors.primary },
          ]}
        >
          <Text style={styles.timerText}>{formatElapsed(elapsed)}</Text>
          <Text style={styles.timerLabel}>
            {screenState === 'running'
              ? 'In prayer'
              : screenState === 'summary'
              ? 'Session saved'
              : 'Ready'}
          </Text>
        </View>
      </Animated.View>

      {/* Summary */}
      {screenState === 'summary' && lastSessionDuration !== undefined && (
        <View style={styles.summaryBadge}>
          <Text style={styles.summaryText}>
            {formatDuration(lastSessionDuration)} of prayer recorded
          </Text>
        </View>
      )}

      {/* Action button */}
      <View style={styles.buttonContainer}>
        {screenState === 'idle' && (
          <TouchableOpacity style={styles.startButton} onPress={onStart}>
            <Text style={styles.startButtonText}>Begin Prayer</Text>
          </TouchableOpacity>
        )}

        {screenState === 'running' && (
          <TouchableOpacity
            style={[styles.stopButton, saving && styles.disabledButton]}
            onPress={onStop}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={colors.textOnPrimary} />
            ) : (
              <Text style={styles.stopButtonText}>Complete & Save</Text>
            )}
          </TouchableOpacity>
        )}

        {screenState === 'summary' && (
          <TouchableOpacity style={styles.startButton} onPress={onReset}>
            <Text style={styles.startButtonText}>Pray Again</Text>
          </TouchableOpacity>
        )}
      </View>
    </Animated.View>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      alignItems: 'center',
      paddingVertical: Spacing.xl,
      paddingHorizontal: Spacing.lg,
    },
    timerRing: {
      marginBottom: Spacing.xl,
    },
    timerRingInner: {
      width: 180,
      height: 180,
      borderRadius: 90,
      borderWidth: 2,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 3,
    },
    timerText: {
      fontSize: 38,
      fontWeight: FontWeight.bold,
      color: colors.timerText,
      fontVariant: ['tabular-nums'] as any,
      letterSpacing: 1,
    },
    timerLabel: {
      fontSize: FontSize.xs,
      color: colors.textTertiary,
      marginTop: 4,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    summaryBadge: {
      backgroundColor: colors.primaryDark,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      borderRadius: Radius.full,
      marginBottom: Spacing.lg,
    },
    summaryText: {
      fontSize: FontSize.sm,
      color: colors.textOnPrimary,
      fontWeight: FontWeight.medium,
    },
    buttonContainer: {
      width: '100%',
    },
    startButton: {
      backgroundColor: colors.primary,
      paddingVertical: 18,
      borderRadius: Radius.xl,
      alignItems: 'center',
      shadowColor: colors.primaryDark,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 6,
      elevation: 3,
    },
    startButtonText: {
      color: colors.textOnPrimary,
      fontSize: FontSize.lg,
      fontWeight: FontWeight.semibold,
      letterSpacing: 0.3,
    },
    stopButton: {
      backgroundColor: colors.surface,
      paddingVertical: 18,
      borderRadius: Radius.xl,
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
  });
}