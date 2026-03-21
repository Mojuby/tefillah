export type SupportedCurrency = 'NGN' | 'GHS' | 'ZAR' | 'USD';

export interface CurrencyConfig {
  code: SupportedCurrency;
  symbol: string;
  presets: number[];
  minAmount: number;
  label: string;
}

export interface DonationParams {
  amount: number;
  currency: SupportedCurrency;
  email: string;
  name: string;
}