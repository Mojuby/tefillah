import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useAuth } from '@/hooks/use-auth';
import { usePrayerTimer } from '@/hooks/use-prayer-timer';
import { savePrayerSession } from '@/services/prayer';
import { PrayerSession } from '@/types/prayer';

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
  if (s === 0) return `${m}m`;
  return `${m}m ${s}s`;
}

type ScreenState = 'idle' | 'running' | 'summary';

export default function PrayerScreen() {
  const { session } = useAuth();
  const { isRunning, elapsed, start, stop, reset } = usePrayerTimer();

  const [screenState, setScreenState] = useState<ScreenState>('idle');
  const [saving, setSaving] = useState(false);
  const [lastSession, setLastSession] = useState<PrayerSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleStart = () => {
    setError(null);
    setLastSession(null);
    start();
    setScreenState('running');
  };

  const handleStop = async () => {
    const result = stop();

    if (!result) {
      setError('Could not stop session — no active timer found.');
      return;
    }

    if (result.duration < 90) {
      Alert.alert(
        'Too short',
        'Your prayer session was less than a minute and a half. Start again when ready.'
      );
      reset();
      setScreenState('idle');
      return;
    }

    if (!session?.user?.id) {
      setError('You must be logged in to save a session.');
      return;
    }

    setSaving(true);
    setError(null);

    const { data, error: saveError } = await savePrayerSession({
      user_id: session.user.id,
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
  };

  const handleReset = () => {
    reset();
    setLastSession(null);
    setError(null);
    setScreenState('idle');
  };

  return (
    <View style={styles.container}>

      {/* Timer display */}
      <View style={styles.timerContainer}>
        <Text style={styles.timerText}>
          {formatElapsed(elapsed)}
        </Text>
        {screenState === 'running' && (
          <Text style={styles.timerLabel}>Prayer in progress</Text>
        )}
        {screenState === 'idle' && (
          <Text style={styles.timerLabel}>Ready when you are</Text>
        )}
        {screenState === 'summary' && lastSession && (
          <Text style={styles.timerLabel}>Session saved</Text>
        )}
      </View>

      {/* Error message */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Summary card */}
      {screenState === 'summary' && lastSession && (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Last session</Text>
          <Text style={styles.summaryDuration}>
            {formatDuration(lastSession.duration)}
          </Text>
          <Text style={styles.summaryTime}>
            {new Date(lastSession.start_time).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
            {' → '}
            {new Date(lastSession.end_time).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      )}

      {/* Actions */}
      <View style={styles.actionsContainer}>
        {screenState === 'idle' && (
          <TouchableOpacity style={styles.primaryButton} onPress={handleStart}>
            <Text style={styles.primaryButtonText}>Start prayer</Text>
          </TouchableOpacity>
        )}

        {screenState === 'running' && (
          <TouchableOpacity
            style={[styles.stopButton, saving && styles.disabledButton]}
            onPress={handleStop}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.primaryButtonText}>Stop & save</Text>
            }
          </TouchableOpacity>
        )}

        {screenState === 'summary' && (
          <TouchableOpacity style={styles.primaryButton} onPress={handleReset}>
            <Text style={styles.primaryButtonText}>Start new session</Text>
          </TouchableOpacity>
        )}
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 48,
  },
  timerText: {
    fontSize: 64,
    fontWeight: '200',
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  timerLabel: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  errorContainer: {
    backgroundColor: '#fff0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    width: '100%',
  },
  errorText: {
    color: '#cc0000',
    fontSize: 14,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: '#f5f5f5',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 32,
    width: '100%',
  },
  summaryTitle: {
    fontSize: 12,
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  summaryDuration: {
    fontSize: 36,
    fontWeight: '600',
    marginBottom: 4,
  },
  summaryTime: {
    fontSize: 14,
    color: '#666',
  },
  actionsContainer: {
    width: '100%',
  },
  primaryButton: {
    backgroundColor: '#000',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
  },
  stopButton: {
    backgroundColor: '#cc0000',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});