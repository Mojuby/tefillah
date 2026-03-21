import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/hooks/use-theme';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export default function WelcomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Layout.screenPaddingH }}>
      <Text style={{ fontSize: FontSize.hero, fontWeight: FontWeight.bold, color: colors.primary, marginBottom: Spacing.sm }}>
        Tefillah
      </Text>
      <Text style={{ fontSize: FontSize.lg, color: colors.textSecondary, marginBottom: Spacing.huge }}>
        Your prayer companion
      </Text>

      <TouchableOpacity
        style={{ width: '100%', backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center', marginBottom: Spacing.md }}
        onPress={() => router.push('/(auth)/signup')}
      >
        <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Create account</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={{ width: '100%', borderWidth: 1.5, borderColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center' }}
        onPress={() => router.push('/(auth)/login')}
      >
        <Text style={{ color: colors.primary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Sign in</Text>
      </TouchableOpacity>
    </View>
  );
}