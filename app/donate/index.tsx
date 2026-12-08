import { useState } from 'react';
import {
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useTheme } from '@/hooks/use-theme';
import { getPaystackPaymentUrl } from '@/lib/donation';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const paymentUrl = getPaystackPaymentUrl();

export default function DonateScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [opening, setOpening] = useState(false);

  const handleDonate = async () => {
    if (!paymentUrl) return;
    setOpening(true);
    try {
      // In-app browser tab; Paystack confirms the payment and emails the receipt.
      await WebBrowser.openBrowserAsync(paymentUrl);
    } catch (err) {
      console.error('[donate] Could not open Paystack page:', err);
      Alert.alert('Could not open payment page', 'Please check your connection and try again.');
    } finally {
      setOpening(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: Layout.screenPaddingH, paddingTop: insets.top + Spacing.xl, paddingBottom: insets.bottom + Spacing.xxxl }}
    >
      <TouchableOpacity style={{ marginBottom: Spacing.lg }} onPress={() => router.back()}>
        <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>← Back</Text>
      </TouchableOpacity>

      <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.md }}>
        Support Tefillah
      </Text>
      <Text style={{ fontSize: FontSize.md, color: colors.textSecondary, lineHeight: 22, marginBottom: Spacing.xxl }}>
        Tefillah is free and always will be. Your support helps us keep it running, improve the app, and reach more people seeking to deepen their prayer life.
      </Text>

      <TouchableOpacity
        style={{ backgroundColor: colors.primary, paddingVertical: 18, borderRadius: Radius.lg, alignItems: 'center', marginBottom: Spacing.lg, opacity: paymentUrl && !opening ? 1 : 0.4 }}
        onPress={handleDonate}
        disabled={!paymentUrl || opening}
      >
        {opening ? (
          <ActivityIndicator color={colors.textOnPrimary} />
        ) : (
          <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.lg, fontWeight: FontWeight.semibold }}>
            {paymentUrl ? 'Donate with Paystack' : 'Donations coming soon'}
          </Text>
        )}
      </TouchableOpacity>

      <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary, textAlign: 'center', lineHeight: 20 }}>
        You choose the amount on Paystack&apos;s secure page. Card, bank transfer, USSD and mobile money are supported. Tefillah never sees your payment details. Thank you 🙏
      </Text>
    </ScrollView>
  );
}
