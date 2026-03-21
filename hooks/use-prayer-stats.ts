import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

interface PrayerStats {
  totalMinutes: number;
  totalSessions: number;
  currentStreak: number;
}

function toLocalDateString(date: Date, timezone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    return `${y}-${m}-${d}`;
  } catch {
    return date.toISOString().split('T')[0];
  }
}

function calculateStreak(
  sessionDates: string[],
  timezone: string
): number {
  if (!sessionDates.length) return 0;

  const uniqueDays = Array.from(new Set(sessionDates)).sort((a, b) =>
    a > b ? -1 : 1
  );

  const today = toLocalDateString(new Date(), timezone);
  const yesterday = toLocalDateString(
    new Date(Date.now() - 24 * 60 * 60 * 1000),
    timezone
  );

  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1]);
    const curr = new Date(uniqueDays[i]);
    const diff = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
    if (diff === 1) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

export function usePrayerStats(
  userId: string | undefined,
  timezone: string = 'UTC'
) {
  const [stats, setStats] = useState<PrayerStats>({
    totalMinutes: 0,
    totalSessions: 0,
    currentStreak: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    // Fetch all sessions for total minutes and session count
    const { data: sessions, error: sessionsError } = await supabase
      .from('prayer_sessions')
      .select('duration, start_time')
      .eq('user_id', userId)
      .order('start_time', { ascending: false });

    if (sessionsError) {
      setError(sessionsError.message);
      setLoading(false);
      return;
    }

    const allSessions = sessions ?? [];
    const totalMinutes = Math.floor(
      allSessions.reduce((sum, s) => sum + s.duration, 0) / 60
    );
    const totalSessions = allSessions.length;

    // Streak uses last 60 days — consistent with dashboard logic
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const recentSessions = allSessions.filter(
      (s) => new Date(s.start_time) >= sixtyDaysAgo
    );

    const sessionDates = recentSessions.map((s) =>
      toLocalDateString(new Date(s.start_time), timezone)
    );

    const currentStreak = calculateStreak(sessionDates, timezone);

    setStats({ totalMinutes, totalSessions, currentStreak });
    setLoading(false);
  }, [userId, timezone]);

  useEffect(() => { fetch(); }, [fetch]);

  return { stats, loading, error, refetch: fetch };
}