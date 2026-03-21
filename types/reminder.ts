export interface Reminder {
  id: string;
  user_id: string;
  title: string;
  time: string; // "HH:MM" in 24hr format
  days_of_week: number[]; // 1=Mon, 2=Tue, ..., 7=Sun (ISO weekday)
  is_enabled: boolean;
  timezone: string;
  notification_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface CreateReminderParams {
  user_id: string;
  title: string;
  time: string;
  days_of_week: number[];
  is_enabled: boolean;
  timezone: string;
  notification_ids: string[];
}

export interface UpdateReminderParams {
  id: string;
  title?: string;
  time?: string;
  days_of_week?: number[];
  is_enabled?: boolean;
  notification_ids?: string[];
}

export const DAY_LABELS: Record<number, string> = {
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
  7: 'Sun',
};

export function formatDaysSummary(days: number[]): string {
  if (days.length === 7) return 'Daily';
  if (days.length === 0) return 'No days selected';
  const sorted = [...days].sort((a, b) => a - b);
  return sorted.map((d) => DAY_LABELS[d]).join(', ');
}

export function formatTime(time: string): string {
  const [hourStr, minuteStr] = time.split(':');
  const hour = parseInt(hourStr, 10);
  const minute = minuteStr;
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minute} ${period}`;
}