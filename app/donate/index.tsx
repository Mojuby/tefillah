import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { useProfile } from '@/hooks/use-profile';
import { getCurrencyFromCountry, CURRENCY_CONFIGS, formatAmount } from '@/lib/paystack';
import { SupportedCurrency } from '@/types/donation';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export default function DonateScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { colors } = useTheme();
  const userId = session?.user?.id;
  const email = session?.user?.email ?? '';
  const { profile, loading } = useProfile(userId);

  const currency: SupportedCurrency = getCurrencyFromCountry(profile?.country_code ?? null);
  const config = CURRENCY_CONFIGS[currency];

  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  const finalAmount = useCustom ? parseInt(customAmount, 10) : selectedAmount;

  const handleContinue = () => {
    if (!finalAmount || isNaN(finalAmount)) {
      Alert.alert('No amount selected', 'Please choose or enter a donation amount.');
      return;
    }
    if (finalAmount < config.minAmount) {
      Alert.alert('Amount too small', `Minimum donation is ${formatAmount(config.minAmount, currency)}.`);
      return;
    }
    if (!email) {
      Alert.alert('Not signed in', 'You need to be signed in to donate.');
      return;
    }
    router.push({
      pathname: '/donate/payment',
      params: { amount: finalAmount.toString(), currency, email, name: profile?.display_name ?? '' },
    } as any);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: Layout.screenPaddingH, paddingTop: Spacing.huge, paddingBottom: Spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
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

      <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: Spacing.md }}>
        Choose an amount ({config.code})
      </Text>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md, marginBottom: Spacing.xl }}>
        {config.presets.map((amount) => {
          const isSelected = selectedAmount === amount && !useCustom;
          return (
            <TouchableOpacity
              key={amount}
              style={{
                width: '47%',
                paddingVertical: 18,
                borderRadius: Radius.lg,
                borderWidth: 1.5,
                borderColor: isSelected ? colors.primary : colors.border,
                alignItems: 'center',
                backgroundColor: isSelected ? colors.primary : colors.surface,
              }}
              onPress={() => { setSelectedAmount(amount); setUseCustom(false); setCustomAmount(''); }}
            >
              <Text style={{ fontSize: FontSize.xl, fontWeight: FontWeight.semibold, color: isSelected ? colors.textOnPrimary : colors.text }}>
                {formatAmount(amount, currency)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: Spacing.md }}>
        Or enter a custom amount
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.lg, marginBottom: Spacing.xxl, backgroundColor: colors.backgroundAlt }}>
        <Text style={{ fontSize: FontSize.xl, fontWeight: FontWeight.semibold, color: colors.text, marginRight: Spacing.sm }}>
          {config.symbol}
        </Text>
        <TextInput
          style={{ flex: 1, paddingVertical: 14, fontSize: FontSize.xl, color: colors.text }}
          placeholder="0"
          placeholderTextColor={colors.textTertiary}
          value={customAmount}
          onChangeText={(text) => { setCustomAmount(text); setUseCustom(true); setSelectedAmount(null); }}
          keyboardType="numeric"
          maxLength={10}
        />
      </View>

      <TouchableOpacity
        style={{ backgroundColor: colors.primary, paddingVertical: 18, borderRadius: Radius.lg, alignItems: 'center', marginBottom: Spacing.lg, opacity: !finalAmount ? 0.4 : 1 }}
        onPress={handleContinue}
        disabled={!finalAmount}
      >
        <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.lg, fontWeight: FontWeight.semibold }}>
          {finalAmount ? `Donate ${formatAmount(finalAmount, currency)}` : 'Select an amount'}
        </Text>
      </TouchableOpacity>

      <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary, textAlign: 'center' }}>
        🔒 Payments processed securely via Paystack
      </Text>
    </ScrollView>
  );
}