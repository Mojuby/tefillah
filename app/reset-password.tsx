import { useEffect, useState } from 'react';
import { View, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import * as Linking from 'expo-linking';
import { Text, TextInput } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { parseAuthRedirect } from '@/utils/auth-redirect';
import { FormScreen } from '@/components/ui/form-screen';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

type Stage = 'verifying' | 'ready' | 'invalid' | 'offline' | 'saving';

/**
 * Target of the password-reset email (tefillah://reset-password#access_token=...).
 * Previously this route did not exist, so the reset link opened a blank
 * "unmatched route" screen and users could never set a new password.
 */
export default function ResetPasswordScreen() {
  const router = useRouter();
  // Not useURL(): on Android it only knows the URL the app was launched with, so
  // a link tapped while the app was already open was missed and this screen spun
  // forever. useLinkingURL() starts from the most recent link.
  const url = Linking.useLinkingURL();
  const { updatePassword } = useAuth();
  const { colors } = useTheme();

  const [stage, setStage] = useState<Stage>('verifying');
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  useEffect(() => {
    let cancelled = false;
    const fail = (text: string | null) => {
      if (cancelled) return;
      setMessage(text);
      setStage('invalid');
    };

    const openLink = async () => {
      const parsed = url ? parseAuthRedirect(url) : ({ kind: 'none' } as const);

      if (parsed.kind === 'error') return fail(parsed.message);
      if (parsed.kind === 'none') {
        // Opened without tokens: allow it only if a recovery session already exists.
        const { data } = await supabase.auth.getSession();
        if (!data.session) return fail(null);
      } else {
        const { error } =
          parsed.kind === 'code'
            ? await supabase.auth.exchangeCodeForSession(parsed.code)
            : await supabase.auth.setSession({ access_token: parsed.accessToken, refresh_token: parsed.refreshToken });
        if (error && isAuthRetryableFetchError(error)) {
          // No connection, or it timed out. The link itself may still be good.
          if (!cancelled) setStage('offline');
          return;
        }
        if (error) return fail(error.message);
      }
      if (!cancelled) setStage('ready');
    };

    openLink().catch(() => fail(null));
    return () => {
      cancelled = true;
    };
  }, [url, attempt]);

  const handleSave = async () => {
    if (password.length < 8) {
      Alert.alert('Weak password', 'Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      Alert.alert('Password mismatch', 'Passwords do not match.');
      return;
    }
    setStage('saving');
    const { error } = await updatePassword(password);
    if (error) {
      setStage('ready');
      Alert.alert('Could not update password', error.message);
      return;
    }
    Alert.alert('Password updated', 'You are now signed in with your new password.');
    router.replace('/(tabs)/prayer');
  };

  const inputStyle = {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    fontSize: FontSize.md,
    marginBottom: Spacing.md,
    color: colors.text,
    backgroundColor: colors.backgroundAlt,
  };

  if (stage === 'verifying') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (stage === 'invalid' || stage === 'offline') {
    const offline = stage === 'offline';
    return (
      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: Layout.screenPaddingH, backgroundColor: colors.background }}>
        <Text style={{ fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.sm }}>
          {offline ? "Couldn't connect" : 'Link expired'}
        </Text>
        <Text style={{ fontSize: FontSize.md, color: colors.textSecondary, marginBottom: Spacing.xxl, lineHeight: 22 }}>
          {offline
            ? 'We could not open your reset link. Check your internet connection and try again.'
            : `${message ?? 'This password reset link is invalid or has expired.'} Please request a new one.`}
        </Text>
        <TouchableOpacity
          style={{ backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center' }}
          onPress={() => {
            if (!offline) return router.replace('/(auth)/forgot-password');
            setStage('verifying');
            setAttempt((n) => n + 1);
          }}
        >
          <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>{offline ? 'Try again' : 'Send a new link'}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <FormScreen centered>
      <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.xxl }}>
        Set a new password
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="New password"
        placeholderTextColor={colors.textTertiary}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
      />
      <TextInput
        style={inputStyle}
        placeholder="Confirm new password"
        placeholderTextColor={colors.textTertiary}
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        autoComplete="new-password"
      />
      <TouchableOpacity
        style={{ backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center', marginTop: Spacing.md, opacity: stage === 'saving' ? 0.6 : 1 }}
        onPress={handleSave}
        disabled={stage === 'saving'}
      >
        {stage === 'saving'
          ? <ActivityIndicator color={colors.textOnPrimary} />
          : <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Save password</Text>}
      </TouchableOpacity>
    </FormScreen>
  );
}
