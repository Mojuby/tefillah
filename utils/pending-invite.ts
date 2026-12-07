import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'tefillah_pending_invite';

/** Remember an invite token opened while signed out, so we can join after sign-in. */
export async function savePendingInvite(token: string): Promise<void> {
  await AsyncStorage.setItem(KEY, token);
}

/** Returns and clears the pending invite token, if any. */
export async function takePendingInvite(): Promise<string | null> {
  const token = await AsyncStorage.getItem(KEY);
  if (token) await AsyncStorage.removeItem(KEY);
  return token;
}
