import { useState, useEffect, useCallback } from 'react';
import { Goal, GoalProgress } from '@/types/goal';
import { getGoal } from '@/services/goal';
import { supabase } from '@/lib/supabase';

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

function getStartOfWeek(timezone: string): Date {
  const now = new Date();
  const localDateStr = toLocalDateString(now, timezone);
  const localDate = new Date(localDateStr + 'T00:00:00');
  const day = localDate.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  localDate.setDate(localDate.getDate() + diff);
  return localDate;
}

export function useGoal(userId: string | undefined, timezone: string = 'UTC') {
  const [goal, setGoal] = useState<Goal | null>(null);
  const [progress, setProgress] = useState<GoalProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!userId) { setLoading(false); return; }
    setLoading(true);

    const { data: goalData, error: goalError } = await getGoal(userId);
    if (goalError) { setError(goalError); setLoading(false); return; }
    setGoal(goalData);

    if (!goalData) { setLoading(false); return; }

    // Fetch today's minutes
    const today = toLocalDateString(new Date(), timezone);
    const tomorrow = toLocalDateString(
      new Date(Date.now() + 24 * 60 * 60 * 1000),
      timezone
    );

    const { data: todaySessions } = await supabase
      .from('prayer_sessions')
      .select('duration')
      .eq('user_id', userId)
      .gte('start_time', today + 'T00:00:00')
      .lt('start_time', tomorrow + 'T00:00:00');

    const dailyMinutes = Math.floor(
      (todaySessions ?? []).reduce((sum, s) => sum + s.duration, 0) / 60
    );

    // Fetch this week's active days
    const startOfWeek = getStartOfWeek(timezone);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);

    const { data: weekSessions } = await supabase
      .from('prayer_sessions')
      .select('start_time')
      .eq('user_id', userId)
      .gte('start_time', startOfWeek.toISOString())
      .lt('start_time', endOfWeek.toISOString());

    const uniqueDays = new Set(
      (weekSessions ?? []).map((s) =>
        toLocalDateString(new Date(s.start_time), timezone)
      )
    );

    setProgress({
      dailyMinutes,
      dailyGoal: goalData.daily_minutes,
      dailyComplete: dailyMinutes >= goalData.daily_minutes,
      weeklyDays: uniqueDays.size,
      weeklyGoal: goalData.weekly_days,
      weeklyComplete: uniqueDays.size >= goalData.weekly_days,
    });

    setLoading(false);
  }, [userId, timezone]);

  useEffect(() => { fetch(); }, [fetch]);

  return { goal, progress, loading, error, refetch: fetch };
}