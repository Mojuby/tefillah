/**
 * Timezone-aware date helpers.
 *
 * All "which day was this session on" logic must use the user's timezone.
 * Before this, the dashboard used UTC dates (start_time.split('T')[0]) and the
 * goals screen sent local-midnight strings without an offset (which Postgres
 * reads as UTC), so sessions near midnight landed on the wrong day and the
 * three screens disagreed about streaks and daily minutes.
 */

export const DEVICE_TIMEZONE: string = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
})();

const DAY_MS = 24 * 60 * 60 * 1000;

function partsInTz(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour') % 24,
    minute: get('minute'),
    second: get('second'),
  };
}

function safeTz(timezone: string | null | undefined): string {
  if (!timezone) return 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return timezone;
  } catch {
    return 'UTC';
  }
}

/** "YYYY-MM-DD" for the given instant as seen in `timezone`. */
export function toLocalDateString(date: Date, timezone: string): string {
  const { year, month, day } = partsInTz(date, safeTz(timezone));
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Offset of `timezone` from UTC at the given instant, in ms (e.g. +1h for Africa/Lagos). */
export function timezoneOffsetMs(date: Date, timezone: string): number {
  const p = partsInTz(date, safeTz(timezone));
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** The UTC instant at which local day `ymd` ("YYYY-MM-DD") starts in `timezone`. */
export function startOfLocalDay(ymd: string, timezone: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d);
  let result = guess - timezoneOffsetMs(new Date(guess), timezone);
  // Re-check once in case a DST change falls between the guess and the result.
  const corrected = guess - timezoneOffsetMs(new Date(result), timezone);
  if (corrected !== result) result = corrected;
  return new Date(result);
}

/** Calendar arithmetic on "YYYY-MM-DD" strings (timezone-free). */
export function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + days * DAY_MS).toISOString().slice(0, 10);
}

/** ISO weekday 1 (Mon) .. 7 (Sun) of a "YYYY-MM-DD" string. */
export function isoWeekday(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return day === 0 ? 7 : day;
}

/** Monday ("YYYY-MM-DD") of the week containing `ymd`. */
export function startOfWeek(ymd: string): string {
  return addDays(ymd, 1 - isoWeekday(ymd));
}

/**
 * Consecutive-day streak ending today or yesterday (a streak is not broken
 * until a full day has been missed). `days` are "YYYY-MM-DD" local dates.
 */
export function calculateStreak(days: string[], today: string): number {
  const set = new Set(days);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export { safeTz as normalizeTimezone };
