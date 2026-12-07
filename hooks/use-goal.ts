import { useState, useEffect, useCallback } from 'react';
import { Goal, GoalProgress } from '@/types/goal';
import { getGoal } from '@/services/goal';
import { supabase } from '@/lib/supabase';
import {
  addDays,
  DEVICE_TIMEZONE,
  startOfLocalDay,
  startOfWeek,
  toLocalDateString,
} from '@/utils/date';

export function useGoal(userId: string | undefined, timezone: string = DEVICE_TIMEZONE) {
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

    // Today's minutes, using real UTC bounds of the user's local day.
    const today = toLocalDateString(new Date(), timezone);
    const { data: todaySessions } = await supabase
      .from('prayer_sessions')
      .select('duration')
      .eq('user_id', userId)
      .gte('start_time', startOfLocalDay(today, timezone).toISOString())
      .lt('start_time', startOfLocalDay(addDays(today, 1), timezone).toISOString());

    const dailyMinutes = Math.floor(
      (todaySessions ?? []).reduce((sum, s) => sum + s.duration, 0) / 60
    );

    // This week's (Mon-Sun, local) active days.
    const monday = startOfWeek(today);
    const { data: weekSessions } = await supabase
      .from('prayer_sessions')
      .select('start_time')
      .eq('user_id', userId)
      .gte('start_time', startOfLocalDay(monday, timezone).toISOString())
      .lt('start_time', startOfLocalDay(addDays(monday, 7), timezone).toISOString());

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