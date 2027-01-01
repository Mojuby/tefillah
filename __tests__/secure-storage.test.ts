import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { secureStorage } from '@/lib/secure-storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => mockStore.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => void mockStore.set(k, v)),
  deleteItemAsync: jest.fn(async (k: string) => void mockStore.delete(k)),
}));

const KEY = 'sb-test-auth-token';
const long = (c: string) => c.repeat(3000);

describe('secureStorage', () => {
  beforeEach(async () => {
    mockStore.clear();
    await AsyncStorage.clear();
    await secureStorage.removeItem(KEY);
  });

  it('round-trips a value larger than one secure entry, in parts under 2048 bytes', async () => {
    const value = `${long('a')}é🙏${long('祈')}`;
    await secureStorage.setItem(KEY, value);
    expect(await secureStorage.getItem(KEY)).toBe(value);
    for (const part of mockStore.values()) expect(Buffer.byteLength(part)).toBeLessThan(2048);
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
  });

  it('leaves nothing behind after replacing with a shorter value, or removing', async () => {
    await secureStorage.setItem(KEY, long('a'));
    await secureStorage.setItem(KEY, 'short');
    expect(mockStore.size).toBe(2);
    expect(await secureStorage.getItem(KEY)).toBe('short');
    await secureStorage.removeItem(KEY);
    expect(mockStore.size).toBe(0);
    expect(await secureStorage.getItem(KEY)).toBeNull();
  });

  it('moves a login saved by an earlier version, so nobody is signed out', async () => {
    await AsyncStorage.setItem(KEY, long('s'));
    expect(await secureStorage.getItem(KEY)).toBe(long('s'));
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
    expect(await secureStorage.getItem(KEY)).toBe(long('s'));
  });

  it('keeps signing in working, without writing plain text, when secure storage fails', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    (SecureStore.setItemAsync as jest.Mock).mockRejectedValueOnce(new Error('keystore'));
    await secureStorage.setItem(KEY, 'value');
    expect(await secureStorage.getItem(KEY)).toBe('value');
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
  });

  it('runs overlapping calls in order', async () => {
    const writes = [secureStorage.setItem(KEY, long('1')), secureStorage.setItem(KEY, long('2'))];
    expect(await secureStorage.getItem(KEY)).toBe(long('2'));
    await Promise.all(writes);
  });
});
