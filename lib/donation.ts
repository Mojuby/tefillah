/**
 * Donations go through a Paystack Payment Page (Paystack dashboard → Payment Pages).
 * The page handles amount, currency, card/bank/USSD/mobile money and receipts, so the
 * app needs no Paystack keys, SDK or webhook. Never put a Paystack secret key in the app.
 *
 * Set EXPO_PUBLIC_PAYSTACK_PAYMENT_URL to the page link, e.g. https://paystack.shop/pay/tefillah
 */
const ALLOWED_HOSTS = ['paystack.com', 'paystack.shop'];

/** Returns the Payment Page URL if it is a valid https Paystack link, otherwise null. */
export function getPaystackPaymentUrl(raw: string | undefined = process.env.EXPO_PUBLIC_PAYSTACK_PAYMENT_URL): string | null {
  const value = raw?.trim();
  if (!value) return null;
  const match = /^https:\/\/([^/?#]+)(\/[^\s]*)?$/i.exec(value);
  if (!match) return null;
  const host = match[1].toLowerCase();
  const allowed = ALLOWED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  return allowed ? value : null;
}
