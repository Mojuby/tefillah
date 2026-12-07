import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { calculateStreak, DEVICE_TIMEZONE, toLocalDateString } from '@/utils/date';

interface PrayerStats {
  totalMinutes: number;
  totalSessions: number;
  currentStreak: number;
}

export function usePrayerStats(
  userId: string | undefined,
  timezone: string = DEVICE_TIMEZONE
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

    const sessionDates = allSessions.map((s) =>
      toLocalDateString(new Date(s.start_time), timezone)
    );
    const currentStreak = calculateStreak(
      sessionDates,
      toLocalDateString(new Date(), timezone)
    );

    setStats({ totalMinutes, totalSessions, currentStreak });
    setLoading(false);
  }, [userId, timezone]);

  useEffect(() => { fetch(); }, [fetch]);

  return { stats, loading, error, refetch: fetch };
}