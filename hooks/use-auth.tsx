import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Session, AuthError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { ensureProfile } from '@/services/profile';
import { registerPushToken, clearPushToken } from '@/utils/push';
import {
  cancelAllReminderNotifications,
  resyncReminderNotifications,
} from '@/utils/reminder-scheduler';

export interface SignUpParams {
  email: string;
  password: string;
  /** Saved to auth user metadata; a DB trigger copies it into `profiles`. */
  profile: {
    country_code: string;
    country_name: string;
    state_name: string;
    timezone: string;
  };
}

interface SignInParams {
  email: string;
  password: string;
}

interface AuthContextValue {
  session: Session | null;
  loading: boolean;
  signUp: (params: SignUpParams) => Promise<{ error: AuthError | null; userId: string | null; signedIn: boolean }>;
  signIn: (params: SignInParams) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<{ error: AuthError | null }>;
  resetPassword: (email: string) => Promise<{ error: AuthError | null }>;
  updatePassword: (password: string) => Promise<{ error: AuthError | null }>;
  deleteAccount: () => Promise<{ error: string | null }>;
}

export const PASSWORD_RESET_REDIRECT = 'tefillah://reset-password';

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * One auth listener for the whole app. Previously every screen that called
 * useAuth() created its own session state + listener, so screens briefly saw
 * `session = null` on mount and the root redirect logic could flicker.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) setSession(data.session);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Post-login housekeeping. Both are best-effort and never block the UI.
  const userId = session?.user?.id;
  useEffect(() => {
    if (!userId || !session) return;
    ensureProfile(session.user).catch((e) => console.warn('[auth] ensureProfile failed', e));
    registerPushToken(userId)
      .then(() => resyncReminderNotifications(userId))
      .catch((e) => console.warn('[auth] push/reminder setup failed', e));
    // Only re-run when the signed-in user changes, not on token refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const value: AuthContextValue = {
    session,
    loading,

    signUp: async ({ email, password, profile }) => {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: profile },
      });
      if (error) return { error, userId: null, signedIn: false };

      // Supabase returns a user with no identities for an already-registered email.
      if (data?.user?.identities && data.user.identities.length === 0) {
        return { error: new AuthError('An account with this email already exists.'), userId: null, signedIn: false };
      }
      // With email confirmation turned off in Supabase, sign-up signs the user
      // straight in and the root layout routes them into the app.
      return { error: null, userId: data?.user?.id ?? null, signedIn: !!data?.session };
    },

    signIn: async ({ email, password }) => {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      return { error };
    },

    signOut: async () => {
      if (userId) await clearPushToken(userId).catch(() => {});
      await cancelAllReminderNotifications().catch(() => {});
      const { error } = await supabase.auth.signOut();
      return { error };
    },

    resetPassword: async (email) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: PASSWORD_RESET_REDIRECT,
      });
      return { error };
    },

    updatePassword: async (password) => {
      const { error } = await supabase.auth.updateUser({ password });
      return { error };
    },

    deleteAccount: async () => {
      // SECURITY DEFINER function: deletes the caller's auth user, which
      // cascades to all of their rows (see supabase/migrations).
      const { error } = await supabase.rpc('delete_own_account');
      if (error) return { error: error.message };
      await cancelAllReminderNotifications().catch(() => {});
      // The session is now invalid server-side; clear it locally.
      await supabase.auth.signOut({ scope: 'local' });
      return { error: null };
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
