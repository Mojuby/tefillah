import { useState } from 'react';
import { TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { FormScreen } from '@/components/ui/form-screen';
import { FormInput } from '@/components/ui/form-input';
import { Spacing, Radius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

// Previously this screen used hard-coded black/grey styles with no theme, so in
// dark mode the title and typed email were near-invisible on the dark background.
export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { resetPassword } = useAuth();
  const { colors } = useTheme();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const goToLogin = () => router.replace('/(auth)/login');

  const handleReset = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      Alert.alert('Missing email', 'Please enter your email address.');
      return;
    }
    setLoading(true);
    const { error } = await resetPassword(trimmedEmail);
    setLoading(false);
    if (error) {
      Alert.alert('Reset failed', error.message);
      return;
    }
    setSent(true);
  };

  const title = { fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.sm } as const;
  const subtitle = { fontSize: FontSize.md, color: colors.textSecondary, marginBottom: Spacing.xxl, lineHeight: 22 } as const;
  const button = { backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center', marginTop: Spacing.sm, marginBottom: Spacing.lg } as const;
  const buttonText = { color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold } as const;

  if (sent) {
    return (
      <FormScreen centered>
        <Text style={title}>Check your email</Text>
        <Text style={subtitle}>If {email.trim()} has an account, a reset link is on its way. Open it on this phone.</Text>
        <TouchableOpacity style={button} onPress={goToLogin}>
          <Text style={buttonText}>Back to sign in</Text>
        </TouchableOpacity>
      </FormScreen>
    );
  }

  return (
    <FormScreen centered>
      <Text style={title}>Reset password</Text>
      <Text style={subtitle}>Enter your email and we&apos;ll send you a reset link.</Text>

      <FormInput
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={handleReset}
      />

      <TouchableOpacity style={[button, loading && { opacity: 0.6 }]} onPress={handleReset} disabled={loading}>
        {loading ? <ActivityIndicator color={colors.textOnPrimary} /> : <Text style={buttonText}>Send reset link</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : goToLogin())} hitSlop={8}>
        <Text style={{ color: colors.textSecondary, fontSize: FontSize.sm, textAlign: 'center' }}>Back to sign in</Text>
      </TouchableOpacity>
    </FormScreen>
  );
}
