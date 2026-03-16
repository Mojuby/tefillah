import { supabase } from '@/lib/supabase';
import { CreatePrayerSessionParams, PrayerSession } from '@/types/prayer';

export async function savePrayerSession(
  params: CreatePrayerSessionParams
): Promise<{ data: PrayerSession | null; error: string | null }> {
  if (!params.user_id) {
    return { data: null, error: 'No authenticated user found.' };
  }

  if (params.duration < 90) {
    return { data: null, error: 'Session duration is too short to save. Sessions must be at least 1 minute 30 seconds to be saved.' };
  }

  const { data, error } = await supabase
    .from('prayer_sessions')
    .insert({
      user_id: params.user_id,
      start_time: params.start_time.toISOString(),
      end_time: params.end_time.toISOString(),
      duration: params.duration,
    })
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data, error: null };
}