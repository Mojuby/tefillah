import { View, TouchableOpacity } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/use-theme';
import { Measured } from '@/components/ui/measured';
import { InnerRoomScene } from '@/components/illustrations';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export default function WelcomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + Spacing.md, paddingBottom: insets.bottom + Spacing.xl, paddingHorizontal: Layout.screenPaddingH }}>
      {/* The inner room: "go into your room, close the door and pray" (Matthew 6:6) */}
      <Measured style={{ flex: 1, borderRadius: Radius.xxl, overflow: 'hidden', backgroundColor: '#0F4C55', marginBottom: Spacing.xl }}>
        {(w, h) => <InnerRoomScene width={w} height={h} />}
      </Measured>

      <Text style={{ fontSize: FontSize.hero, fontWeight: FontWeight.semibold, letterSpacing: -1, color: colors.text, textAlign: 'center' }}>
        tefillah
      </Text>
      <Text style={{ fontSize: FontSize.lg, color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs, marginBottom: Spacing.xxl }}>
        Go into your room, close the door, and pray.
      </Text>

      <TouchableOpacity
        style={{ width: '100%', backgroundColor: colors.primary, paddingVertical: 17, borderRadius: Radius.full, alignItems: 'center', marginBottom: Spacing.md }}
        onPress={() => router.push('/(auth)/signup')}
      >
        <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Create account</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={{ width: '100%', paddingVertical: 15, borderRadius: Radius.full, alignItems: 'center' }}
        onPress={() => router.push('/(auth)/login')}
      >
        <Text style={{ color: colors.primary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>I already have an account</Text>
      </TouchableOpacity>
    </View>
  );
}
