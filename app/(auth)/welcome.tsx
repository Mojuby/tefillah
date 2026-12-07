import { View, TouchableOpacity } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { useTheme } from '@/hooks/use-theme';
import { BrandMark } from '@/components/brand-mark';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export default function WelcomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Layout.screenPaddingH }}>
      <BrandMark size={96} />
      <Text style={{ fontSize: FontSize.hero, fontWeight: FontWeight.semibold, letterSpacing: -1, color: colors.text, marginTop: Spacing.lg, marginBottom: Spacing.xs }}>
        tefillah
      </Text>
      <Text style={{ fontSize: FontSize.lg, color: colors.textSecondary, marginBottom: Spacing.huge }}>
        A quieter prayer habit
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