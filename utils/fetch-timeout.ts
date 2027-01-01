/**
 * Wraps fetch so sign-in and password requests give up after `ms`. React Native
 * on Android has no network timeout of its own, and the Supabase client runs
 * auth calls one at a time, so one stalled request left every later one waiting.
 * Other requests (data reads and writes) are passed through unchanged.
 */
export function withAuthTimeout(fetchFn: typeof fetch, ms = 20000): typeof fetch {
  return async (input, init) => {
    const url = typeof input === 'string' ? input : 'url' in input ? input.url : input.href;
    if (!url.includes('/auth/v1/') || init?.signal) return fetchFn(input, init);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try {
      return await fetchFn(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };
}
