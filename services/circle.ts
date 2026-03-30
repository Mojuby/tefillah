import { supabase } from '@/lib/supabase';
import { Circle, CircleMember, CircleWithMemberCount } from '@/types/circle';

function generateToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let token = '';
  for (let i = 0; i < 10; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

function getTodayForTimezone(timezone: string): string {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    return `${y}-${m}-${d}`;
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

export async function createCircle(params: {
  name: string;
  userId: string;
}): Promise<{ data: Circle | null; error: string | null }> {
  const { data: existingMemberships, error: membershipError } = await supabase
    .from('circle_members')
    .select('circle_id')
    .eq('user_id', params.userId);

  if (membershipError) return { data: null, error: membershipError.message };

  if ((existingMemberships?.length ?? 0) >= 5) {
    return { data: null, error: 'You can only belong to 5 circles at a time.' };
  }

  const token = generateToken();
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

  const { data: circle, error: circleError } = await supabase
    .from('circles')
    .insert({
      name: params.name.trim(),
      created_by: params.userId,
      invite_token: token,
      invite_expires_at: expiresAt,
      max_members: 10,
      new_owner_notified: true,
    })
    .select()
    .single();

  if (circleError) {
    if (circleError.code === '23505') {
      return { data: null, error: 'You already have a circle with that name.' };
    }
    return { data: null, error: circleError.message };
  }

  const { error: memberError } = await supabase
    .from('circle_members')
    .insert({ circle_id: circle.id, user_id: params.userId });

  if (memberError) return { data: null, error: memberError.message };

  return { data: circle, error: null };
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
    .select('*')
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

export async function getCircleByToken(
  token: string
): Promise<{ data: Circle | null; error: string | null }> {
  const { data, error } = await supabase
    .from('circles')
    .select('*')
    .eq('invite_token', token)
    .single();

  if (error) return { data: null, error: 'Invalid or expired invite link.' };

  const now = new Date();
  const expires = new Date(data.invite_expires_at);
  if (now > expires) {
    return { data: null, error: 'This invite link has expired.' };
  }

  return { data, error: null };
}

export async function joinCircle(params: {
  circleId: string;
  userId: string;
}): Promise<{ error: string | null }> {
  const { data: userMemberships } = await supabase
    .from('circle_members')
    .select('circle_id')
    .eq('user_id', params.userId);

  if ((userMemberships?.length ?? 0) >= 5) {
    return { error: 'You can only belong to 5 circles at a time.' };
  }

  const { data: members } = await supabase
    .from('circle_members')
    .select('user_id')
    .eq('circle_id', params.circleId);

  if ((members?.length ?? 0) >= 10) {
    return { error: 'This circle is full (max 10 members).' };
  }

  const alreadyMember = members?.some((m) => m.user_id === params.userId);
  if (alreadyMember) {
    return { error: 'already_member' };
  }

  const { error } = await supabase
    .from('circle_members')
    .insert({ circle_id: params.circleId, user_id: params.userId });

  if (error) return { error: error.message };
  return { error: null };
}

export async function leaveCircle(params: {
  circleId: string;
  userId: string;
}): Promise<{ error: string | null }> {
  const { data: circle, error: circleError } = await supabase
    .from('circles')
    .select('*')
    .eq('id', params.circleId)
    .single();

  if (circleError) return { error: circleError.message };

  const isCreator = circle.created_by === params.userId;

  if (isCreator) {
    const { data: otherMembers, error: membersError } = await supabase
      .from('circle_members')
      .select('user_id, joined_at')
      .eq('circle_id', params.circleId)
      .neq('user_id', params.userId)
      .order('joined_at', { ascending: true })
      .limit(1);

    if (membersError) return { error: membersError.message };

    // Remove nudges first
    await supabase
      .from('nudges')
      .delete()
      .eq('circle_id', params.circleId)
      .or(`from_user_id.eq.${params.userId},to_user_id.eq.${params.userId}`);

    // Remove membership before touching the circle
    const { error: leaveError } = await supabase
      .from('circle_members')
      .delete()
      .eq('circle_id', params.circleId)
      .eq('user_id', params.userId);

    if (leaveError) return { error: leaveError.message };

    if (!otherMembers || otherMembers.length === 0) {
      // No other members — delete the circle
      const { error: deleteError } = await supabase
        .from('circles')
        .delete()
        .eq('id', params.circleId);

      if (deleteError) return { error: deleteError.message };
    } else {
      // Transfer ownership
      const newOwner = otherMembers[0];
      const { error: transferError } = await supabase
        .rpc('transfer_circle_ownership', {
          p_circle_id: params.circleId,
          p_new_owner_id: newOwner.user_id,
        });

      if (transferError) return { error: transferError.message };
    }

    return { error: null };
  }

  // Non-creator leaving — remove nudges then membership
  await supabase
    .from('nudges')
    .delete()
    .eq('circle_id', params.circleId)
    .or(`from_user_id.eq.${params.userId},to_user_id.eq.${params.userId}`);

  const { error: leaveError } = await supabase
    .from('circle_members')
    .delete()
    .eq('circle_id', params.circleId)
    .eq('user_id', params.userId);

  if (leaveError) return { error: leaveError.message };

  // Check if circle is now empty — if so delete it
  const { data: remainingMembers } = await supabase
    .from('circle_members')
    .select('user_id')
    .eq('circle_id', params.circleId);

  if (!remainingMembers || remainingMembers.length === 0) {
    await supabase
      .from('circles')
      .delete()
      .eq('id', params.circleId);
  }

  return { error: null };
}

export async function markOwnerNotified(
  circleId: string
): Promise<void> {
  await supabase
    .from('circles')
    .update({ new_owner_notified: true })
    .eq('id', circleId);
}

export async function getCircleDetail(params: {
  circleId: string;
  viewerUserId: string;
}): Promise<{ data: { circle: Circle; members: CircleMember[] } | null; error: string | null }> {
  const { data: circle, error: circleError } = await supabase
    .from('circles')
    .select('*')
    .eq('id', params.circleId)
    .single();

  if (circleError) return { data: null, error: circleError.message };

  const { data: memberships, error: memberError } = await supabase
    .from('circle_members')
    .select('user_id, joined_at')
    .eq('circle_id', params.circleId);

  if (memberError) return { data: null, error: memberError.message };

  const userIds = memberships?.map((m) => m.user_id) ?? [];

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, timezone, display_name')
    .in('id', userIds);

  const profileMap: Record<string, { timezone: string; display_name: string | null }> = {};
  profiles?.forEach((p) => { profileMap[p.id] = { timezone: p.timezone, display_name: p.display_name }; });

  const yesterday = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
  const { data: sessions } = await supabase
    .from('prayer_sessions')
    .select('user_id, start_time')
    .in('user_id', userIds)
    .gte('start_time', yesterday);

  const todayUTC = new Date().toISOString().split('T')[0];
  const { data: nudgesData } = await supabase
    .from('nudges')
    .select('to_user_id')
    .eq('circle_id', params.circleId)
    .eq('from_user_id', params.viewerUserId)
    .eq('nudge_date', todayUTC);

  const nudgedUserIds = new Set(nudgesData?.map((n) => n.to_user_id) ?? []);

  const members: CircleMember[] = (memberships ?? []).map((m) => {
    const profile = profileMap[m.user_id];
    const timezone = profile?.timezone ?? 'UTC';
    const todayLocal = getTodayForTimezone(timezone);

    const prayedToday = (sessions ?? []).some((s) => {
      if (s.user_id !== m.user_id) return false;
      const sessionLocal = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date(s.start_time));
      return sessionLocal === todayLocal;
    });

    return {
      circle_id: params.circleId,
      user_id: m.user_id,
      joined_at: m.joined_at,
      display_name: profileMap[m.user_id]?.display_name ?? null,
      timezone,
      prayed_today: prayedToday,
      nudged_today: nudgedUserIds.has(m.user_id),
    };
  });

  return { data: { circle, members }, error: null };
}

export async function sendNudge(params: {
  circleId: string;
  fromUserId: string;
  toUserId: string;
}): Promise<{ error: string | null }> {
  const todayUTC = new Date().toISOString().split('T')[0];

  const { error } = await supabase.from('nudges').insert({
    circle_id: params.circleId,
    from_user_id: params.fromUserId,
    to_user_id: params.toUserId,
    nudge_date: todayUTC,
  });

  if (error) {
    if (error.code === '23505') return { error: 'already_nudged' };
    return { error: error.message };
  }

  return { error: null };
}

export async function regenerateInviteToken(params: {
  circleId: string;
  userId: string;
}): Promise<{ data: string | null; error: string | null }> {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

  const { error } = await supabase
    .from('circles')
    .update({ invite_token: token, invite_expires_at: expiresAt })
    .eq('id', params.circleId)
    .eq('created_by', params.userId);

  if (error) return { data: null, error: error.message };
  return { data: token, error: null };
}