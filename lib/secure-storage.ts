import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

/**
 * Keeps the login in the phone's encrypted storage (Android Keystore / iOS
 * Keychain) instead of plain app storage.
 *
 * - One secure entry should stay under 2048 bytes and a session is bigger, so a
 *   value is split into parts. The entry under `key` says which set of parts is
 *   current and is written last, so an interrupted save leaves the old value.
 * - Logins saved by earlier versions are moved across on first read, so nobody
 *   is signed out by the update.
 * - If secure storage fails, the value is kept in memory only. Signing in still
 *   works, and nothing is written unencrypted.
 */

// Up to 3 bytes per UTF-16 unit, so at most 1950 bytes.
const PART_LENGTH = 650;

const memory = new Map<string, string>();

type Pointer = { set: string; count: number };

function parsePointer(raw: string | null): Pointer | null {
  const match = /^v1:([ab]):(\d+)$/.exec(raw ?? '');
  return match ? { set: match[1], count: Number(match[2]) } : null;
}

const partKey = (key: string, set: string, i: number) => `${key}.${set}.${i}`;

async function deleteParts(key: string, pointer: Pointer | null): Promise<void> {
  if (!pointer) return;
  for (let i = 0; i < pointer.count; i++) {
    await SecureStore.deleteItemAsync(partKey(key, pointer.set, i));
  }
}

async function write(key: string, value: string): Promise<void> {
  const current = parsePointer(await SecureStore.getItemAsync(key).catch(() => null));
  const set = current?.set === 'a' ? 'b' : 'a';
  const count = Math.max(1, Math.ceil(value.length / PART_LENGTH));
  for (let i = 0; i < count; i++) {
    await SecureStore.setItemAsync(partKey(key, set, i), value.slice(i * PART_LENGTH, (i + 1) * PART_LENGTH));
  }
  await SecureStore.setItemAsync(key, `v1:${set}:${count}`);
  await deleteParts(key, current).catch(() => {});
}

async function read(key: string): Promise<string | null> {
  const pointer = parsePointer(await SecureStore.getItemAsync(key));
  if (!pointer) return null;
  let value = '';
  for (let i = 0; i < pointer.count; i++) {
    const part = await SecureStore.getItemAsync(partKey(key, pointer.set, i));
    if (part === null) return null;
    value += part;
  }
  return value;
}

async function save(key: string, value: string): Promise<void> {
  try {
    await write(key, value);
    memory.delete(key);
  } catch (e) {
    console.warn('[secure-storage] Could not save; keeping it in memory only', e);
    memory.set(key, value);
    // Don't let an older login come back after a restart.
    await SecureStore.deleteItemAsync(key).catch(() => {});
  }
  await AsyncStorage.removeItem(key);
}

async function load(key: string): Promise<string | null> {
  const held = memory.get(key);
  if (held !== undefined) return held;
  try {
    const value = await read(key);
    if (value !== null) return value;
  } catch (e) {
    console.warn('[secure-storage] Could not read', e);
  }
  const legacy = await AsyncStorage.getItem(key);
  if (legacy !== null) await save(key, legacy);
  return legacy;
}

async function remove(key: string): Promise<void> {
  memory.delete(key);
  await AsyncStorage.removeItem(key);
  const pointer = parsePointer(await SecureStore.getItemAsync(key).catch(() => null));
  await SecureStore.deleteItemAsync(key);
  await deleteParts(key, pointer);
}

// One operation at a time, so a read never sees a half-finished save.
let queue: Promise<unknown> = Promise.resolve();
function inOrder<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

export const secureStorage = {
  getItem: (key: string) => inOrder(() => load(key)),
  setItem: (key: string, value: string) => inOrder(() => save(key, value)),
  removeItem: (key: string) => inOrder(() => remove(key)),
};

/** Secure storage exists on phones only; the web preview uses AsyncStorage. */
export const authStorage = Platform.OS === 'web' ? AsyncStorage : secureStorage;
