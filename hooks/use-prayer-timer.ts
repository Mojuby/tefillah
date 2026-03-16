import { useState, useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';

interface PrayerTimerState {
  isRunning: boolean;
  elapsed: number; // seconds
  startTime: Date | null;
}

interface PrayerTimerActions {
  start: () => void;
  stop: () => { startTime: Date; endTime: Date; duration: number } | null;
  reset: () => void;
}

export function usePrayerTimer(): PrayerTimerState & PrayerTimerActions {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [startTime, setStartTime] = useState<Date | null>(null);

  // Refs for values we need inside intervals/event listeners
  // without triggering re-renders.
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isRunningRef = useRef(false);
  const elapsedRef = useRef(0);
  const backgroundedAtRef = useRef<Date | null>(null);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startInterval = useCallback(() => {
    clearTimer();
    intervalRef.current = setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
    }, 1000);
  }, [clearTimer]);

  // Handle app going to background and returning.
  useEffect(() => {
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (!isRunningRef.current) return;

      if (nextState === 'background' || nextState === 'inactive') {
        // App is going to background — pause the interval and
        // record when we backgrounded.
        clearTimer();
        backgroundedAtRef.current = new Date();
      } else if (nextState === 'active') {
        // App returned to foreground — do NOT add background
        // time to elapsed. Just resume the interval from where we left off.
        backgroundedAtRef.current = null;
        startInterval();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, [clearTimer, startInterval]);

  // Cleanup interval on unmount.
  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  const start = useCallback(() => {
    const now = new Date();
    setStartTime(now);
    setElapsed(0);
    elapsedRef.current = 0;
    isRunningRef.current = true;
    setIsRunning(true);
    startInterval();
  }, [startInterval]);

  const stop = useCallback(() => {
    if (!isRunningRef.current || !startTime) return null;

    clearTimer();
    isRunningRef.current = false;
    setIsRunning(false);

    const endTime = new Date();
    const duration = elapsedRef.current;

    return { startTime, endTime, duration };
  }, [clearTimer, startTime]);

  const reset = useCallback(() => {
    clearTimer();
    isRunningRef.current = false;
    elapsedRef.current = 0;
    setIsRunning(false);
    setElapsed(0);
    setStartTime(null);
  }, [clearTimer]);

  return { isRunning, elapsed, startTime, start, stop, reset };
}