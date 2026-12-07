import { useState } from 'react';
import { View, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Text, TextInput } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { colors } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) { Alert.alert('Missing fields', 'Please enter your email and password.'); return; }
    setLoading(true);
    const { error } = await signIn({ email, password });
    setLoading(false);
    if (error) { Alert.alert('Login failed', error.message); return; }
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

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background, paddingHorizontal: Layout.screenPaddingH, justifyContent: 'center' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.xxl }}>Sign in</Text>

      <TextInput
        style={inputStyle}
        placeholder="Email"
        placeholderTextColor={colors.textTertiary}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />

      {/* Password with eye toggle */}
      <View style={{ marginBottom: Spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md, backgroundColor: colors.backgroundAlt }}>
          <TextInput
            style={{ flex: 1, paddingHorizontal: Spacing.lg, paddingVertical: 14, fontSize: FontSize.md, color: colors.text }}
            placeholder="Password"
            placeholderTextColor={colors.textTertiary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoComplete="password"
          />
          <TouchableOpacity
            style={{ paddingHorizontal: Spacing.md }}
            onPress={() => setShowPassword((prev) => !prev)}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.textTertiary}
            />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')} style={{ alignSelf: 'flex-end', marginBottom: Spacing.xl }}>
        <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary }}>Forgot password?</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={{ backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center', marginBottom: Spacing.lg, opacity: loading ? 0.6 : 1 }}
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? <ActivityIndicator color={colors.textOnPrimary} /> : <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Sign in</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/(auth)/signup')}>
        <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary, textAlign: 'center' }}>Don&apos;t have an account? Sign up</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}