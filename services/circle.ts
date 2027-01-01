import { supabase } from '@/lib/supabase';
import { Circle, CircleInvite, CircleInviteToken, CircleMember, CircleWithMemberCount } from '@/types/circle';

// Every write that crosses users (create/join/leave/nudge/regenerate) goes
// through a SECURITY DEFINER function in supabase/migrations, which enforces
// the limits atomically. The client checks were racy and bypassable.

const CIRCLE_COLUMNS = 'id, name, created_by, max_members, new_owner_notified, created_at';

export async function createCircle(params: {
  name: string;
}): Promise<{ data: Circle | null; error: string | null }> {
  const { data, error } = await supabase.rpc('create_circle', { p_name: params.name.trim() });
  if (error) return { data: null, error: error.message };
  return { data: data as Circle, error: null };
}

export async function getUserCircles(
  userId: string
): Promise<{ data: CircleWithMemberCount[]; error: string | null }> {
  const { data: memberships, error: memberError } = await supabase
    .from('circle_members')
    .select('circle_id')
    .eq('user_id', userId);

  if (memberError) return { data: [], error: memberError.message };
  if (!memberships?.length) return { data: [], error: null };

  const circleIds = memberships.map((m) => m.circle_id);

  const { data: circles, error: circleError } = await supabase
    .from('circles')
    .select(CIRCLE_COLUMNS)
    .in('id', circleIds)
    .order('created_at', { ascending: false });

  if (circleError) return { data: [], error: circleError.message };

  const { data: counts } = await supabase
    .from('circle_members')
    .select('circle_id')
    .in('circle_id', circleIds);

  const countMap: Record<string, number> = {};
  counts?.forEach((c) => {
    countMap[c.circle_id] = (countMap[c.circle_id] ?? 0) + 1;
  });

  const result: CircleWithMemberCount[] = (circles ?? []).map((c) => ({
    ...c,
    member_count: countMap[c.id] ?? 0,
  }));

  return { data: result, error: null };
}

export async function getCircleInvite(
  token: string
): Promise<{ data: CircleInvite | null; error: string | null }> {
  const { data, error } = await supabase.rpc('get_circle_invite', { p_token: token });
  if (error) return { data: null, error: 'Could not load this invite. Please try again.' };
  const invite = (data as CircleInvite[] | null)?.[0];
  if (!invite) return { data: null, error: 'Invalid or expired invite link.' };
  if (invite.expired) return { data: null, error: 'This invite link has expired. Ask the circle owner for a new one.' };
  return { data: invite, error: null };
}

/** Joins via invite token. Returns the circle id (also when already a member). */
export async function joinCircleWithInvite(
  token: string
): Promise<{ circleId: string | null; error: string | null }> {
  const { data, error } = await supabase.rpc('join_circle_with_invite', { p_token: token });
  if (error) return { circleId: null, error: error.message };
  return { circleId: data as string, error: null };
}

export async function leaveCircle(circleId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('leave_circle', { p_circle_id: circleId });
  return { error: error?.message ?? null };
}

export async function markOwnerNotified(circleId: string): Promise<void> {
  await supabase.rpc('mark_circle_owner_notified', { p_circle_id: circleId });
}

export async function getCircleDetail(params: {
  circleId: string;
}): Promise<{
  data: { circle: Circle; members: CircleMember[]; invite: CircleInviteToken | null } | null;
  error: string | null;
}> {
  const { data: circle, error: circleError } = await supabase
    .from('circles')
    .select(CIRCLE_COLUMNS)
    .eq('id', params.circleId)
    .single();

  if (circleError) return { data: null, error: circleError.message };

  // Only the minimal shared status (prayed today / nudged today) is returned;
  // circle-mates cannot read each other's prayer sessions.
  const { data: rows, error: membersError } = await supabase.rpc('get_circle_members', {
    p_circle_id: params.circleId,
  });
  if (membersError) return { data: null, error: membersError.message };

  const members: CircleMember[] = ((rows ?? []) as Omit<CircleMember, 'circle_id'>[]).map((m) => ({
    ...m,
    circle_id: params.circleId,
  }));

  // Comes back empty for everyone but the owner.
  const { data: invite } = await supabase
    .from('circle_invites')
    .select('token, expires_at')
    .eq('circle_id', params.circleId)
    .maybeSingle();

  return { data: { circle: circle as Circle, members, invite: invite as CircleInviteToken | null }, error: null };
}

/** Owner only. Also replaces the invite link, so the person can't rejoin with it. */
export async function removeMember(params: { circleId: string; userId: string }): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('remove_circle_member', {
    p_circle_id: params.circleId,
    p_user_id: params.userId,
  });
  return { error: error?.message ?? null };
}

export async function sendNudge(params: {
  circleId: string;
  toUserId: string;
}): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('send_nudge', {
    p_circle_id: params.circleId,
    p_to_user_id: params.toUserId,
  });
  if (error) {
    if (error.code === '23505') return { error: 'already_nudged' };
    return { error: error.message };
  }
  return { error: null };
}

export async function regenerateInviteToken(
  circleId: string
): Promise<{ data: string | null; error: string | null }> {
  const { data, error } = await supabase.rpc('regenerate_circle_invite', { p_circle_id: circleId });
  if (error) return { data: null, error: error.message };
  return { data: data as string, error: null };
}
