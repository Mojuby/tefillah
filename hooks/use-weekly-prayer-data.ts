import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import {
  addDays,
  calculateStreak,
  DEVICE_TIMEZONE,
  startOfLocalDay,
  startOfWeek,
  toLocalDateString,
} from '@/utils/date';

export interface DayData {
  label: string;
  date: string;
  minutes: number;
  isToday: boolean;
}

export interface WeeklySummary {
  totalMinutes: number;
  daysActive: number;
  currentStreak: number;
}

export interface WeeklyPrayerData {
  days: DayData[];
  summary: WeeklySummary;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function useWeeklyPrayerData(
  userId: string | undefined,
  refreshKey: number = 0,
  timezone: string = DEVICE_TIMEZONE
): WeeklyPrayerData {
  const [days, setDays] = useState<DayData[]>([]);
  const [summary, setSummary] = useState<WeeklySummary>({
    totalMinutes: 0,
    daysActive: 0,
    currentStreak: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchData() {
      setLoading(true);
      setError(null);

      const today = toLocalDateString(new Date(), timezone);
      const monday = startOfWeek(today);

      const { data, error: fetchError } = await supabase
        .from('prayer_sessions')
        .select('start_time, duration')
        .eq('user_id', userId)
        .gte('start_time', startOfLocalDay(monday, timezone).toISOString())
        .lt('start_time', startOfLocalDay(addDays(monday, 7), timezone).toISOString())
        .order('start_time', { ascending: true });

      if (cancelled) return;

      if (fetchError) {
        setError(fetchError.message);
        setLoading(false);
        return;
      }

      const weekDays: DayData[] = DAY_LABELS.map((label, i) => {
        const date = addDays(monday, i);
        return { label, date, minutes: 0, isToday: date === today };
      });
      const secondsByDay = new Map<string, number>();
      (data ?? []).forEach((session) => {
        const day = toLocalDateString(new Date(session.start_time), timezone);
        secondsByDay.set(day, (secondsByDay.get(day) ?? 0) + session.duration);
      });
      // Sum seconds first, then round, so several short sessions still count.
      weekDays.forEach((d) => { d.minutes = Math.floor((secondsByDay.get(d.date) ?? 0) / 60); });

      const totalMinutes = weekDays.reduce((sum, d) => sum + d.minutes, 0);
      const daysActive = weekDays.filter((d) => secondsByDay.has(d.date)).length;

      // Streak: look back far enough to cover long streaks.
      const { data: recent } = await supabase
        .from('prayer_sessions')
        .select('start_time')
        .eq('user_id', userId)
        .gte('start_time', startOfLocalDay(addDays(today, -366), timezone).toISOString())
        .order('start_time', { ascending: false });

      if (cancelled) return;

      const currentStreak = calculateStreak(
        (recent ?? []).map((s) => toLocalDateString(new Date(s.start_time), timezone)),
        today
      );

      setDays(weekDays);
      setSummary({ totalMinutes, daysActive, currentStreak });
      setLoading(false);
    }

    fetchData();
    return () => { cancelled = true; };
  }, [userId, tick, refreshKey, timezone]);

  return { days, summary, loading, error, refetch };
}