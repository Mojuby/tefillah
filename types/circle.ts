export interface Circle {
  id: string;
  name: string;
  created_by: string;
  max_members: number;
  new_owner_notified: boolean;
  created_at: string;
}

/** The shareable link's token. Only the circle owner can read it. */
export interface CircleInviteToken {
  token: string;
  expires_at: string;
}

export interface CircleMember {
  circle_id: string;
  user_id: string;
  joined_at: string;
  // Joined from profiles
  display_name: string | null;
  timezone: string;
  // Computed
  prayed_today: boolean;
  nudged_today: boolean;
}

export interface CircleWithMemberCount extends Circle {
  member_count: number;
}

export interface CircleInvite {
  circle_id: string;
  name: string;
  member_count: number;
  max_members: number;
  expired: boolean;
}
