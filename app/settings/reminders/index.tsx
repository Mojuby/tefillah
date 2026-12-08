import { useState, useEffect, useCallback } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { useReminders } from '@/hooks/use-reminders';
import { useNotificationPermissions } from '@/hooks/use-notification-permissions';
import { updateReminder, deleteReminder } from '@/services/prayer-reminders';
import { cancelReminderNotifications, rescheduleReminder } from '@/utils/reminder-scheduler';
import { Reminder, formatDaysSummary, formatTime } from '@/types/reminder';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function RemindersScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const userId = session?.user?.id;
  const { reminders, loading, refetch } = useReminders(userId);
  const { status, requestPermissions } = useNotificationPermissions();
  const [localReminders, setLocalReminders] = useState<Reminder[]>([]);

  useEffect(() => { setLocalReminders(reminders); }, [reminders]);

  useEffect(() => {
    if (status === 'unknown') requestPermissions();
  }, [status, requestPermissions]);

  useFocusEffect(useCallback(() => { refetch(); }, [refetch]));

  const handleToggle = async (reminder: Reminder, value: boolean) => {
    setLocalReminders((prev) =>
      prev.map((r) => (r.id === reminder.id ? { ...r, is_enabled: value } : r))
    );
    const newIds = await rescheduleReminder(reminder.notification_ids, { ...reminder, is_enabled: value });
    await updateReminder({ id: reminder.id, is_enabled: value, notification_ids: newIds });
  };

  const handleDelete = (reminder: Reminder) => {
    Alert.alert('Delete reminder', `Delete "${reminder.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await cancelReminderNotifications(reminder.notification_ids);
          await deleteReminder(reminder.id);
          refetch();
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {status === 'denied' && (
        <View style={{ backgroundColor: colors.warning + '20', paddingHorizontal: Layout.screenPaddingH, paddingVertical: Spacing.md }}>
          <Text style={{ fontSize: FontSize.sm, color: colors.warning, lineHeight: 18 }}>
            Notifications are disabled. Enable them in your device settings to receive prayer reminders.
          </Text>
        </View>
      )}

      <FlatList
        data={localReminders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: Layout.screenPaddingH, paddingTop: insets.top + Spacing.xl, paddingBottom: insets.bottom + 100 }}
        ListHeaderComponent={
          <View style={{ marginBottom: Spacing.xl }}>
            <TouchableOpacity style={{ marginBottom: Spacing.lg }} onPress={() => router.replace('/settings' as any)}>
              <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>← Back</Text>
            </TouchableOpacity>
            <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text }}>Reminders</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={{ paddingTop: 60, alignItems: 'center', gap: Spacing.sm }}>
            <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.semibold, color: colors.text }}>No reminders yet</Text>
            <Text style={{ fontSize: FontSize.md, color: colors.textTertiary, textAlign: 'center', lineHeight: 22 }}>
              Add a reminder to get notified when it&apos;s time to pray.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.borderLight }}
            onPress={() => router.push(`/settings/reminders/edit/${item.id}` as any)}
            onLongPress={() => handleDelete(item)}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: colors.text, marginBottom: 4 }}>
                {item.title}
              </Text>
              <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary }}>
                {formatTime(item.time)} · {formatDaysSummary(item.days_of_week)}
              </Text>
            </View>
            <Switch
              value={item.is_enabled}
              onValueChange={(value) => handleToggle(item, value)}
              trackColor={{ false: colors.borderLight, true: colors.primary }}
              thumbColor={colors.textOnPrimary}
            />
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity
        style={{ position: 'absolute', bottom: insets.bottom + Spacing.xl, left: Layout.screenPaddingH, right: Layout.screenPaddingH, backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.lg, alignItems: 'center' }}
        onPress={() => router.push('/settings/reminders/new' as any)}
      >
        <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>+ Add reminder</Text>
      </TouchableOpacity>
    </View>
  );
}