import { useState, useEffect } from 'react';
import { Session, AuthError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthState {
  session: Session | null;
  loading: boolean;
}

interface SignUpParams {
  email: string;
  password: string;
}

interface SignInParams {
  email: string;
  password: string;
}

interface AuthActions {
  signUp: (params: SignUpParams) => Promise<{ error: AuthError | null; userId: string | null }>;
  signIn: (params: SignInParams) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<{ error: AuthError | null }>;
  resetPassword: (email: string) => Promise<{ error: AuthError | null }>;
}

export function useAuth(): AuthState & AuthActions {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async ({ email, password }: SignUpParams) => {
    const { data, error } = await supabase.auth.signUp({ email, password });

    if (error) return { error, userId: null };

    // Supabase returns a user with empty identities for duplicate emails
    if (data?.user && data.user.identities && data.user.identities.length === 0) {
      return {
        error: new AuthError('An account with this email already exists.'),
        userId: null,
      };
    }

    return { error, userId: data?.user?.id ?? null };
  };

  const signIn = async ({ email, password }: SignInParams) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    return { error };
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'tefillah://reset-password',
    });
    return { error };
  };

  return { session, loading, signUp, signIn, signOut, resetPassword };
}