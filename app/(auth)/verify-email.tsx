import { View, TouchableOpacity } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/use-theme';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

// Themed (it used hard-coded black/grey before, unreadable in dark mode).
export default function VerifyEmailScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingHorizontal: Layout.screenPaddingH, paddingTop: insets.top, paddingBottom: insets.bottom, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.md, textAlign: 'center' }}>
        Verify your email
      </Text>
      <Text style={{ fontSize: FontSize.md, color: colors.textSecondary, textAlign: 'center', marginBottom: Spacing.lg, lineHeight: 24 }}>
        We sent a confirmation link to your email address. Open it to activate your account.
      </Text>
      <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary, textAlign: 'center', marginBottom: Spacing.xxxl }}>
        Once verified, come back and sign in.
      </Text>
      <TouchableOpacity
        style={{ width: '100%', backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center' }}
        onPress={() => router.replace('/(auth)/login')}
      >
        <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Go to sign in</Text>
      </TouchableOpacity>
    </View>
  );
}
