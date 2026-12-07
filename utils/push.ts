import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { supabase } from '@/lib/supabase';

/**
 * Registers this device for push notifications (used for circle nudges) and
 * stores the Expo push token in `push_tokens`. The DB sends the push
 * when a nudge row is inserted (see supabase/migrations).
 *
 * Android requires Firebase Cloud Messaging credentials uploaded to EAS for
 * getExpoPushTokenAsync to succeed in a release build; see README.
 */
export async function registerPushToken(userId: string): Promise<void> {
  if (Platform.OS === 'web' || !Device.isDevice) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  let { status } = await Notifications.getPermissionsAsync();
  if (status === 'undetermined') {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  if (status !== 'granted') return;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    console.warn('[push] No EAS projectId; cannot get a push token.');
    return;
  }

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });

  const { error } = await supabase
    .from('push_tokens')
    .upsert({ user_id: userId, token, updated_at: new Date().toISOString() });
  if (error) console.warn('[push] Failed to save push token:', error.message);
}

/** Remove this device's token so a signed-out device stops receiving nudges. */
export async function clearPushToken(userId: string): Promise<void> {
  await supabase.from('push_tokens').delete().eq('user_id', userId);
}
