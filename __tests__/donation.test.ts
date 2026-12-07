import { getPaystackPaymentUrl } from '@/lib/donation';

describe('getPaystackPaymentUrl', () => {
  it('accepts Paystack payment page links', () => {
    expect(getPaystackPaymentUrl('https://paystack.shop/pay/tefillah')).toBe('https://paystack.shop/pay/tefillah');
    expect(getPaystackPaymentUrl(' https://paystack.com/pay/tefillah ')).toBe('https://paystack.com/pay/tefillah');
  });

  it('rejects missing, non-https and non-Paystack links', () => {
    expect(getPaystackPaymentUrl(undefined)).toBeNull();
    expect(getPaystackPaymentUrl('')).toBeNull();
    expect(getPaystackPaymentUrl('http://paystack.com/pay/tefillah')).toBeNull();
    expect(getPaystackPaymentUrl('https://evil.com/pay/tefillah')).toBeNull();
    expect(getPaystackPaymentUrl('https://paystack.com.evil.com/pay')).toBeNull();
    expect(getPaystackPaymentUrl('https://evilpaystack.com/pay')).toBeNull();
  });
});
