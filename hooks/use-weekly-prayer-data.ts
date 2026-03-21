import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { PrayerSession } from '@/types/prayer';

export interface DayData {
  label: string;       // 'Mon', 'Tue', etc.
  date: string;        // ISO date string YYYY-MM-DD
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

function getStartOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diff = day === 0 ? -6 : 1 - day; // adjust to Monday
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildWeekDays(startOfWeek: Date): DayData[] {
  const today = toDateString(new Date());
  return DAY_LABELS.map((label, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    const date = toDateString(d);
    return { label, date, minutes: 0, isToday: date === today };
  });
}

interface SessionWithStartTime {
  start_time: string;
}

function calculateStreak(sessions: SessionWithStartTime[]): number {
  if (sessions.length === 0) return 0;

  // Get unique days that had at least one session, sorted descending.
  const sessionDays = Array.from(
    new Set(sessions.map((s) => s.start_time.split('T')[0]))
  ).sort((a, b) => (a > b ? -1 : 1));

  const today = toDateString(new Date());
  const yesterday = toDateString(
    new Date(Date.now() - 24 * 60 * 60 * 1000)
  );

  // Streak only counts if user prayed today or yesterday.
  if (sessionDays[0] !== today && sessionDays[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 1; i < sessionDays.length; i++) {
    const prev = new Date(sessionDays[i - 1]);
    const curr = new Date(sessionDays[i]);
    const diffDays =
      (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

export function useWeeklyPrayerData(userId: string | undefined): WeeklyPrayerData {
  const [days, setDays] = useState<DayData[]>([]);
  const [summary, setSummary] = useState<WeeklySummary>({
    totalMinutes: 0,
    daysActive: 0,
    currentStreak: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = () => setTick((t) => t + 1);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchData() {
      setLoading(true);
      setError(null);

      const now = new Date();
      const startOfWeek = getStartOfWeek(now);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 7);

      const { data, error: fetchError } = await supabase
        .from('prayer_sessions')
        .select('*')
        .eq('user_id', userId)
        .gte('start_time', startOfWeek.toISOString())
        .lt('start_time', endOfWeek.toISOString())
        .order('start_time', { ascending: true });

      if (cancelled) return;

      if (fetchError) {
        setError(fetchError.message);
        setLoading(false);
        return;
      }

      const sessions: PrayerSession[] = data ?? [];
      const weekDays = buildWeekDays(startOfWeek);

      // Aggregate duration in seconds per day, then convert to minutes.
      sessions.forEach((session) => {
        const sessionDate = session.start_time.split('T')[0];
        const day = weekDays.find((d) => d.date === sessionDate);
        if (day) {
          day.minutes += Math.floor(session.duration / 60);
        }
      });

      const totalMinutes = weekDays.reduce((sum, d) => sum + d.minutes, 0);
      const daysActive = weekDays.filter((d) => d.minutes > 0).length;

      // Streak needs all past sessions, not just this week.
      // Fetch last 60 days to calculate accurately.
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

      const { data: allRecentData } = await supabase
        .from('prayer_sessions')
        .select('start_time')
        .eq('user_id', userId)
        .gte('start_time', sixtyDaysAgo.toISOString())
        .order('start_time', { ascending: false });

      if (cancelled) return;

      const currentStreak = calculateStreak(allRecentData ?? []);

      setDays(weekDays);
      setSummary({ totalMinutes, daysActive, currentStreak });
      setLoading(false);
    }

    fetchData();
    return () => { cancelled = true; };
  }, [userId, tick]);

  return { days, summary, loading, error, refetch };
}