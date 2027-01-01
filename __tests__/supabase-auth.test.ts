import { webcrypto, createHash } from 'crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { installCrypto } from '@/lib/crypto-polyfill';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@/lib/secure-storage', () => ({
  authStorage: require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
}));
jest.mock('expo-crypto', () => {
  const { webcrypto: node } = require('crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    getRandomValues: (a: Uint8Array) => node.getRandomValues(a),
    digest: (alg: string, data: BufferSource) => node.subtle.digest(alg, data),
  };
});

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://proj.supabase.co';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon';

const VERIFIER_KEY = 'sb-proj-auth-token-code-verifier';
const realFetch = global.fetch;

// The real Supabase client, with only the network replaced.
describe('password reset with the real Supabase client', () => {
  const calls: { url: string; body: any }[] = [];
  let reply: () => Promise<Response>;
  let client: typeof import('@/lib/supabase');

  beforeAll(() => {
    global.fetch = (async (input: any, init: any) => {
      calls.push({ url: String(input), body: JSON.parse(init.body) });
      return reply();
    }) as typeof fetch;
    client = require('@/lib/supabase');
  });
  afterAll(() => {
    client.supabase.auth.stopAutoRefresh();
    global.fetch = realFetch;
  });

  it('asks for a one-time code, hashed from a secret kept on the phone', async () => {
    reply = async () => new Response('{}', { status: 200 });
    await client.supabase.auth.resetPasswordForEmail('a@b.c', { redirectTo: 'tefillah://reset-password' });
    const body = calls.at(-1)!.body;
    const verifier = JSON.parse((await AsyncStorage.getItem(VERIFIER_KEY))!).split('/')[0];
    expect(body.code_challenge_method).toBe('s256');
    expect(body.code_challenge).toBe(createHash('sha256').update(verifier).digest('base64url'));
  });

  it('can retry the same link after the connection drops', async () => {
    const before = await AsyncStorage.getItem(VERIFIER_KEY);
    reply = async () => { throw new TypeError('Network request failed'); };
    expect((await client.exchangeResetCode('code1')).error).toBeTruthy();
    expect(await AsyncStorage.getItem(VERIFIER_KEY)).toBe(before);

    const user = { id: 'u1', aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '' };
    const session = { access_token: 'x.y.z', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, user };
    reply = async () => new Response(JSON.stringify(session), { status: 200 });
    expect((await client.exchangeResetCode('code1')).error).toBeNull();
    expect(calls.at(-1)!.body).toMatchObject({ auth_code: 'code1', code_verifier: JSON.parse(before!).split('/')[0] });
    expect(await AsyncStorage.getItem(VERIFIER_KEY)).toBeNull();
  });

  it('refuses a code when this phone did not ask for a reset', async () => {
    const sent = calls.length;
    expect((await client.exchangeResetCode('someone-elses')).error).toBeTruthy();
    expect(calls.length).toBe(sent);
  });
});

describe('installCrypto', () => {
  it('fills in what React Native lacks and leaves a real implementation alone', () => {
    const bare: { crypto?: any } = {};
    installCrypto(bare);
    expect(bare.crypto.getRandomValues(new Uint8Array(4))).toHaveLength(4);
    expect(() => bare.crypto.subtle.digest('MD5', new Uint8Array())).toThrow();
    const full = { crypto: webcrypto as unknown };
    installCrypto(full);
    expect(full.crypto).toBe(webcrypto);
  });
});
