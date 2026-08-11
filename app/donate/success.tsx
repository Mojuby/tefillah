import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { formatAmount } from '@/lib/paystack';
import { SupportedCurrency } from '@/types/donation';

export default function DonationSuccessScreen() {
  const router = useRouter();
  const { amount, currency } = useLocalSearchParams<{
    amount: string;
    currency: string;
  }>();

  const formattedAmount = amount && currency
    ? formatAmount(parseInt(amount, 10), currency as SupportedCurrency)
    : '';

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>🙏</Text>
      <Text style={styles.title}>Thank you</Text>
      <Text style={styles.subtitle}>
        Your donation{formattedAmount ? ` of ${formattedAmount}` : ''} means a lot to us. You&apos;re helping keep Tefillah free and growing for everyone.
      </Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.replace('/(tabs)/prayer')}
      >
        <Text style={styles.buttonText}>Return to prayer</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: '#fff',
  },
  emoji: { fontSize: 64, marginBottom: 24 },
  title: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#555',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 48,
  },
  button: {
    width: '100%',
    backgroundColor: '#000',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
});