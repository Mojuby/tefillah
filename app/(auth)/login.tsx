import { useState } from 'react';
import { TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { FormScreen } from '@/components/ui/form-screen';
import { FormInput, PasswordInput } from '@/components/ui/form-input';
import { Spacing, Radius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { colors } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) { Alert.alert('Missing fields', 'Please enter your email and password.'); return; }
    setLoading(true);
    const { error } = await signIn({ email: trimmedEmail, password });
    setLoading(false);
    if (error) { Alert.alert('Login failed', error.message); return; }
  };

  return (
    <FormScreen centered>
      <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/welcome'))} hitSlop={12} style={{ alignSelf: 'flex-start', marginBottom: Spacing.lg }}>
        <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>← Back</Text>
      </TouchableOpacity>

      <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.xxl }}>Sign in</Text>

      <FormInput
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
      />
      <PasswordInput placeholder="Password" value={password} onChangeText={setPassword} autoComplete="password" onSubmitEditing={handleLogin} returnKeyType="go" />

      <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')} hitSlop={8} style={{ alignSelf: 'flex-end', marginBottom: Spacing.xl }}>
        <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary }}>Forgot password?</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={{ backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center', marginBottom: Spacing.lg, opacity: loading ? 0.6 : 1 }}
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? <ActivityIndicator color={colors.textOnPrimary} /> : <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Sign in</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.replace('/(auth)/signup')} hitSlop={8}>
        <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary, textAlign: 'center' }}>Don&apos;t have an account? Sign up</Text>
      </TouchableOpacity>
    </FormScreen>
  );
}
