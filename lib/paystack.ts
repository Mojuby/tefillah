import { SupportedCurrency, CurrencyConfig, DonationParams } from '@/types/donation';

export const CURRENCY_CONFIGS: Record<SupportedCurrency, CurrencyConfig> = {
  NGN: {
    code: 'NGN',
    symbol: '₦',
    presets: [1000, 2500, 5000, 10000],
    minAmount: 100,
    label: 'Nigerian Naira',
  },
  GHS: {
    code: 'GHS',
    symbol: 'GH₵',
    presets: [10, 25, 50, 100],
    minAmount: 1,
    label: 'Ghanaian Cedi',
  },
  ZAR: {
    code: 'ZAR',
    symbol: 'R',
    presets: [50, 100, 250, 500],
    minAmount: 10,
    label: 'South African Rand',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    presets: [5, 10, 25, 50],
    minAmount: 1,
    label: 'US Dollar',
  },
};

export function getCurrencyFromCountry(countryCode: string | null): SupportedCurrency {
  switch (countryCode) {
    case 'NG': return 'NGN';
    case 'GH': return 'GHS';
    case 'ZA': return 'ZAR';
    default: return 'USD';
  }
}

export function buildPaystackUrl(params: DonationParams): string {
  const publicKey = process.env.EXPO_PUBLIC_PAYSTACK_KEY;

  if (!publicKey) {
    throw new Error('Missing EXPO_PUBLIC_PAYSTACK_KEY in environment variables.');
  }

  // Paystack amounts are in smallest currency unit (kobo for NGN, pesewas for GHS, etc.)
  const amountInSmallestUnit = params.amount * 100;

  const callbackUrl = encodeURIComponent('tefillah://donate/success');
  const cancelUrl = encodeURIComponent('tefillah://donate/cancel');

  const queryParams = new URLSearchParams({
    key: publicKey,
    email: params.email,
    amount: amountInSmallestUnit.toString(),
    currency: params.currency,
    callback_url: decodeURIComponent(callbackUrl),
    channels: 'card,bank,ussd,mobile_money',
  });

  return `https://checkout.paystack.com/pay?${queryParams.toString()}`;
}

export function formatAmount(amount: number, currency: SupportedCurrency): string {
  const config = CURRENCY_CONFIGS[currency];
  return `${config.symbol}${amount.toLocaleString()}`;
}