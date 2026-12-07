import * as Notifications from 'expo-notifications';
import { Reminder } from '@/types/reminder';
import { getReminders, updateReminder } from '@/services/prayer-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function cancelReminderNotifications(
  notificationIds: string[]
): Promise<void> {
  await Promise.all(
    notificationIds.map((id) =>
      Notifications.cancelScheduledNotificationAsync(id).catch(() => {})
    )
  );
}

export async function scheduleReminderNotifications(
  reminder: Pick<Reminder, 'title' | 'time' | 'days_of_week'>
): Promise<string[]> {
  const [hourStr, minuteStr] = reminder.time.split(':');
  const hour = parseInt(hourStr, 10);
  const minute = parseInt(minuteStr, 10);

  if (isNaN(hour) || isNaN(minute)) return [];

  const body = reminder.title.trim() || "It's time to pray.";
  const scheduledIds: string[] = [];

  for (const day of reminder.days_of_week) {
    try {
      const expoWeekday = day === 7 ? 1 : day + 1;

      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Tefillah',
          body,
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: expoWeekday,
          hour,
          minute,
        },
      });

      scheduledIds.push(id);
    } catch (err) {
      console.warn(`[reminder-scheduler] Failed to schedule day ${day}:`, err);
    }
  }

  return scheduledIds;
}

export async function rescheduleReminder(
  oldNotificationIds: string[],
  reminder: Pick<Reminder, 'title' | 'time' | 'days_of_week' | 'is_enabled'>
): Promise<string[]> {
  await cancelReminderNotifications(oldNotificationIds);

  if (!reminder.is_enabled || reminder.days_of_week.length === 0) {
    return [];
  }

  return scheduleReminderNotifications(reminder);
}
/**
 * Local notifications live on the device, not in the database. Re-create them
 * from the user's saved reminders after sign-in so reminders work on a fresh
 * install / new phone, and so IDs stored in the DB match this device.
 */
export async function resyncReminderNotifications(userId: string): Promise<void> {
  const { data: reminders, error } = await getReminders(userId);
  if (error) return;

  await Notifications.cancelAllScheduledNotificationsAsync();

  for (const reminder of reminders) {
    const ids = reminder.is_enabled ? await scheduleReminderNotifications(reminder) : [];
    await updateReminder({ id: reminder.id, notification_ids: ids });
  }
}

/** Stop all of this device's reminders (sign-out / account deletion). */
export async function cancelAllReminderNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
