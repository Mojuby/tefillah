import * as Notifications from 'expo-notifications';
import { Reminder } from '@/types/reminder';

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