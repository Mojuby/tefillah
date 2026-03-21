import { useState, useEffect, useCallback } from 'react';
import { CircleWithMemberCount } from '@/types/circle';
import { getUserCircles } from '@/services/circle';

export function useCircles(userId: string | undefined) {
  const [circles, setCircles] = useState<CircleWithMemberCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!userId) { setLoading(false); return; }
    setLoading(true);
    setCircles([]);
    const { data, error } = await getUserCircles(userId);
    setCircles(data);
    setError(error);
    setLoading(false);
  }, [userId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { circles, loading, error, refetch: fetch };
}