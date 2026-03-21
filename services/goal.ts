import { supabase } from '@/lib/supabase';
import { Goal } from '@/types/goal';

export async function getGoal(
  userId: string
): Promise<{ data: Goal | null; error: string | null }> {
  const { data, error } = await supabase
    .from('goals')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error?.code === 'PGRST116') return { data: null, error: null };
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function upsertGoal(params: {
  userId: string;
  dailyMinutes: number;
  weeklyDays: number;
}): Promise<{ error: string | null }> {
  const { userId, dailyMinutes, weeklyDays } = params;

  const { error } = await supabase.from('goals').upsert(
    {
      user_id: userId,
      daily_minutes: dailyMinutes,
      weekly_days: weeklyDays,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error) return { error: error.message };
  return { error: null };
}