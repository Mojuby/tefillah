import '@/lib/crypto-polyfill';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { authStorage } from '@/lib/secure-storage';
import { withAuthTimeout } from '@/utils/fetch-timeout';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/**
 * False when the build was made without EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY.
 * The root layout shows a configuration error screen instead of crashing.
 * EAS cloud builds do NOT read your local .env: set these as EAS environment
 * variables (see README).
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        storage: authStorage,
        // Email links carry a one-time code that only works together with a secret
        // kept on the phone that asked for it, never the login itself.
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
      global: { fetch: withAuthTimeout((input, init) => fetch(input, init)) },
    })
  : (null as unknown as SupabaseClient);

/**
 * Exchanges the code from a password-reset link for a session.
 *
 * supabase-js throws away this phone's half of the code after any failure, even
 * a dropped connection, which would make "Try again" useless. Put it back so the
 * same link can be retried, and so a bogus link can't spoil a genuine one.
 */
export async function exchangeResetCode(code: string) {
  const key = `${(supabase.auth as unknown as { storageKey: string }).storageKey}-code-verifier`;
  const verifier = await authStorage.getItem(key);
  let succeeded = false;
  try {
    const result = await supabase.auth.exchangeCodeForSession(code);
    succeeded = !result.error;
    return result;
  } finally {
    if (!succeeded && verifier) await authStorage.setItem(key, verifier);
  }
}
