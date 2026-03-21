import { supabase } from '@/lib/supabase';
import { CreateReminderParams, Reminder, UpdateReminderParams } from '@/types/reminder';

export async function getReminders(
  userId: string
): Promise<{ data: Reminder[]; error: string | null }> {
  const { data, error } = await supabase
    .from('reminders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) return { data: [], error: error.message };
  return { data: data ?? [], error: null };
}

export async function createReminder(
  params: CreateReminderParams
): Promise<{ data: Reminder | null; error: string | null }> {
  const { data, error } = await supabase
    .from('reminders')
    .insert({
      user_id: params.user_id,
      title: params.title,
      time: params.time,
      days_of_week: params.days_of_week,
      is_enabled: params.is_enabled,
      timezone: params.timezone,
      notification_ids: params.notification_ids,
    })
    .select()
    .single();

  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function updateReminder(
  params: UpdateReminderParams
): Promise<{ error: string | null }> {
  const { id, ...updates } = params;

  const { error } = await supabase
    .from('reminders')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) return { error: error.message };
  return { error: null };
}

export async function deleteReminder(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('reminders')
    .delete()
    .eq('id', id);

  if (error) return { error: error.message };
  return { error: null };
}