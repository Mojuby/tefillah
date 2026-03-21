import { supabase } from '@/lib/supabase';
import { CreateProfileParams, Profile, UpdateProfileParams } from '@/types/profile';

export async function createProfile(
  params: CreateProfileParams
): Promise<{ error: string | null }> {
  const { error } = await supabase.from('profiles').insert({
    id: params.id,
    country_code: params.country_code,
    country_name: params.country_name,
    state_name: params.state_name,
    timezone: params.timezone,
  });

  if (error) return { error: error.message };
  return { error: null };
}

export async function getProfile(
  userId: string
): Promise<{ data: Profile | null; error: string | null }> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export function getDaysUntilNameChange(
  displayNameUpdatedAt: string | null
): number {
  if (!displayNameUpdatedAt) return 0;
  const updatedAt = new Date(displayNameUpdatedAt);
  const now = new Date();
  const diffMs = now.getTime() - updatedAt.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const remaining = 14 - diffDays;
  return remaining > 0 ? remaining : 0;
}

export async function updateProfile(
  params: UpdateProfileParams
): Promise<{ error: string | null }> {
  const { id, display_name, ...locationUpdates } = params;

  if (display_name !== undefined) {
    const { data: current, error: fetchError } = await supabase
      .from('profiles')
      .select('display_name, display_name_updated_at')
      .eq('id', id)
      .single();

    // Profile row doesn't exist — insert instead of update
    if (fetchError?.code === 'PGRST116') {
      const { error: insertError } = await supabase
        .from('profiles')
        .insert({
          id,
          display_name,
          display_name_updated_at: new Date().toISOString(),
          ...locationUpdates,
        });
      if (insertError) return { error: insertError.message };
      return { error: null };
    }

    // Enforce 14-day cooldown if name was previously set
    if (current && current.display_name !== null && current.display_name_updated_at) {
      const daysRemaining = getDaysUntilNameChange(current.display_name_updated_at);
      if (daysRemaining > 0) {
        return {
          error: `You can change your display name again in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}.`,
        };
      }
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        display_name,
        display_name_updated_at: new Date().toISOString(),
        ...locationUpdates,
      })
      .eq('id', id);

    if (error) return { error: error.message };
    return { error: null };
  }

  // Location-only update — no cooldown
  const { error } = await supabase
    .from('profiles')
    .update(locationUpdates)
    .eq('id', id);

  if (error) return { error: error.message };
  return { error: null };
}