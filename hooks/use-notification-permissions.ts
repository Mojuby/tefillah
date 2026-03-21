import { useState, useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type PermissionStatus = 'unknown' | 'granted' | 'denied' | 'loading';

export function useNotificationPermissions() {
  const [status, setStatus] = useState<PermissionStatus>('loading');

  useEffect(() => {
    checkPermissions();
  }, []);

  async function checkPermissions() {
    if (Platform.OS === 'web') {
      setStatus('denied');
      return;
    }
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') {
      setStatus('granted');
    } else {
      setStatus('unknown');
    }
  }

  async function requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    const { status } = await Notifications.requestPermissionsAsync();
    const granted = status === 'granted';
    setStatus(granted ? 'granted' : 'denied');
    return granted;
  }

  return { status, requestPermissions };
}