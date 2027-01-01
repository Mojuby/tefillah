import { useState, useEffect, useCallback } from 'react';
import { Circle, CircleInviteToken, CircleMember } from '@/types/circle';
import { getCircleDetail } from '@/services/circle';

export function useCircleDetail(circleId: string, viewerUserId: string | undefined) {
  const [circle, setCircle] = useState<Circle | null>(null);
  const [members, setMembers] = useState<CircleMember[]>([]);
  const [invite, setInvite] = useState<CircleInviteToken | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!viewerUserId) { setLoading(false); return; }
    setLoading(true);
    const { data, error } = await getCircleDetail({ circleId });
    if (data) {
      setCircle(data.circle);
      setMembers(data.members);
      setInvite(data.invite);
    }
    setError(error);
    setLoading(false);
  }, [circleId, viewerUserId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { circle, members, invite, loading, error, refetch: fetch };
}