import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { buildPaystackUrl } from '@/lib/paystack';
import { SupportedCurrency } from '@/types/donation';

export default function PaymentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    amount: string;
    currency: string;
    email: string;
    name: string;
  }>();

  const [, setLoading] = useState(true);

  useEffect(() => {
    openPaystack();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openPaystack = async () => {
    try {
      const amount = parseInt(params.amount, 10);
      const currency = params.currency as SupportedCurrency;
      const email = params.email;
      const name = params.name ?? '';

      if (!amount || !currency || !email) {
        Alert.alert('Error', 'Missing payment details.');
        router.back();
        return;
      }

      const url = buildPaystackUrl({ amount, currency, email, name });

      const result = await WebBrowser.openAuthSessionAsync(
        url,
        'tefillah://donate'
      );

      if (result.type === 'success') {
        const returnUrl = result.url;

        if (returnUrl.includes('donate/success') || returnUrl.includes('trxref')) {
          router.replace({
            pathname: '/donate/success',
            params: { amount: params.amount, currency },
          } as any);
        } else {
          // User cancelled or payment failed
          router.replace('/(tabs)/prayer');
        }
      } else {
        // Browser dismissed without completing
        router.replace('/(tabs)/prayer');
      }
    } catch (err) {
      console.error('[payment] Error opening Paystack:', err);
      Alert.alert('Payment error', 'Something went wrong. Please try again.');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" />
      <Text style={styles.text}>Opening secure payment...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    gap: 16,
  },
  text: {
    fontSize: 15,
    color: '#666',
  },
});