import { useState } from 'react';
import { View, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { FormScreen } from '@/components/ui/form-screen';
import { FormInput, PasswordInput } from '@/components/ui/form-input';
import {
  LocationFields,
  EMPTY_LOCATION,
  locationError,
  locationTimezone,
  type LocationValue,
} from '@/components/location-fields';
import { Spacing, Radius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export default function SignupScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const { colors } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [location, setLocation] = useState<LocationValue>(EMPTY_LOCATION);
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password || !confirmPassword) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Password mismatch', 'Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Weak password', 'Password must be at least 8 characters.');
      return;
    }
    const locError = locationError(location);
    if (locError) {
      Alert.alert('Missing location', locError);
      return;
    }

    setLoading(true);
    const { error: signUpError, signedIn } = await signUp({
      email: trimmedEmail,
      password,
      profile: {
        country_code: location.countryCode!,
        country_name: location.countryName!,
        state_name: location.stateName ?? '',
        timezone: locationTimezone(location)!,
      },
    });
    setLoading(false);

    if (signUpError) {
      Alert.alert('Sign up failed', signUpError.message);
      return;
    }
    // If Supabase signed them straight in, the root layout takes them into the app.
    if (!signedIn) router.replace('/(auth)/verify-email');
  };

  return (
    <FormScreen>
      <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/welcome'))} hitSlop={12} style={{ alignSelf: 'flex-start', marginBottom: Spacing.lg }}>
        <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>← Back</Text>
      </TouchableOpacity>

      <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.xxl }}>
        Create account
      </Text>

      <FormInput
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <PasswordInput placeholder="Password (8+ characters)" value={password} onChangeText={setPassword} autoComplete="new-password" />
      <PasswordInput placeholder="Confirm password" value={confirmPassword} onChangeText={setConfirmPassword} autoComplete="new-password" />

      <View style={{ marginTop: Spacing.xs }}>
        <LocationFields value={location} onChange={setLocation} />
      </View>

      <TouchableOpacity
        style={{ backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center', marginBottom: Spacing.lg, marginTop: Spacing.sm, opacity: loading ? 0.6 : 1 }}
        onPress={handleSignUp}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color={colors.textOnPrimary} />
          : <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Create account</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.replace('/(auth)/login')} hitSlop={8}>
        <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary, textAlign: 'center' }}>
          Already have an account? Sign in
        </Text>
      </TouchableOpacity>
    </FormScreen>
  );
}
