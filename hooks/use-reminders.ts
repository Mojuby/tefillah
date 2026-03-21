import { useState, useEffect, useCallback } from 'react';
import { Reminder } from '@/types/reminder';
import { getReminders } from '@/services/prayer-reminders';

export function useReminders(userId: string | undefined) {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await getReminders(userId);
    setReminders(data);
    setError(error);
    setLoading(false);
  }, [userId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { reminders, loading, error, refetch: fetch };
}