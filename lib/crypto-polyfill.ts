import * as Crypto from 'expo-crypto';

/**
 * React Native has no Web Crypto. Without it the Supabase client falls back to
 * Math.random and an unhashed challenge for the one-time codes used in
 * password reset, so give it the phone's secure random generator and SHA-256.
 * Import this before creating the Supabase client.
 */
type PartialCrypto = { getRandomValues?: unknown; subtle?: unknown };

export function installCrypto(target: { crypto?: unknown } = globalThis): void {
  const existing = (target.crypto ?? {}) as PartialCrypto;
  if (existing.getRandomValues && existing.subtle) return;

  const filled: PartialCrypto = {
    getRandomValues: existing.getRandomValues ?? Crypto.getRandomValues,
    subtle: existing.subtle ?? {
      digest: (algorithm: string, data: BufferSource) => {
        if (algorithm !== 'SHA-256') throw new Error(`Unsupported digest: ${algorithm}`);
        return Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, data);
      },
    },
  };
  Object.defineProperty(target, 'crypto', { value: filled, configurable: true, writable: true });
}

installCrypto();
