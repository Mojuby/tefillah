import { createClient, SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
        storage: AsyncStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
      global: { fetch: withAuthTimeout((input, init) => fetch(input, init)) },
    })
  : (null as unknown as SupabaseClient);
