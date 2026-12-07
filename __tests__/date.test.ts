import {
  addDays,
  calculateStreak,
  isoWeekday,
  startOfLocalDay,
  startOfWeek,
  timezoneOffsetMs,
  toLocalDateString,
} from '@/utils/date';

describe('toLocalDateString', () => {
  it('uses the given timezone, not UTC', () => {
    // 23:30 UTC on Jan 1 is already Jan 2 in Lagos (UTC+1).
    const instant = new Date('2026-01-01T23:30:00Z');
    expect(toLocalDateString(instant, 'UTC')).toBe('2026-01-01');
    expect(toLocalDateString(instant, 'Africa/Lagos')).toBe('2026-01-02');
    expect(toLocalDateString(instant, 'America/New_York')).toBe('2026-01-01');
  });

  it('falls back to UTC for an invalid timezone', () => {
    expect(toLocalDateString(new Date('2026-01-01T23:30:00Z'), 'Not/AZone')).toBe('2026-01-01');
  });
});

describe('startOfLocalDay', () => {
  it('returns the UTC instant of local midnight', () => {
    expect(startOfLocalDay('2026-03-10', 'Africa/Lagos').toISOString()).toBe('2026-03-09T23:00:00.000Z');
    expect(startOfLocalDay('2026-03-10', 'UTC').toISOString()).toBe('2026-03-10T00:00:00.000Z');
    expect(startOfLocalDay('2026-01-15', 'America/New_York').toISOString()).toBe('2026-01-15T05:00:00.000Z');
  });

  it('handles DST days', () => {
    // US DST starts 2026-03-08; midnight is still EST (UTC-5).
    expect(startOfLocalDay('2026-03-08', 'America/New_York').toISOString()).toBe('2026-03-08T05:00:00.000Z');
    // Day after: EDT (UTC-4).
    expect(startOfLocalDay('2026-03-09', 'America/New_York').toISOString()).toBe('2026-03-09T04:00:00.000Z');
  });
});

describe('timezoneOffsetMs', () => {
  it('reports the offset east of UTC as positive', () => {
    expect(timezoneOffsetMs(new Date('2026-06-01T12:00:00Z'), 'Africa/Lagos')).toBe(60 * 60 * 1000);
  });
});

describe('calendar helpers', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('computes ISO weekdays and week starts (Monday)', () => {
    expect(isoWeekday('2026-12-07')).toBe(1); // Monday
    expect(isoWeekday('2026-12-13')).toBe(7); // Sunday
    expect(startOfWeek('2026-12-13')).toBe('2026-12-07');
    expect(startOfWeek('2026-12-07')).toBe('2026-12-07');
  });
});

describe('calculateStreak', () => {
  const today = '2026-12-07';

  it('is 0 with no sessions', () => {
    expect(calculateStreak([], today)).toBe(0);
  });

  it('counts consecutive days ending today', () => {
    expect(calculateStreak(['2026-12-07', '2026-12-06', '2026-12-05'], today)).toBe(3);
  });

  it('keeps the streak alive if the last session was yesterday', () => {
    expect(calculateStreak(['2026-12-06', '2026-12-05'], today)).toBe(2);
  });

  it('breaks after a missed day', () => {
    expect(calculateStreak(['2026-12-05', '2026-12-04'], today)).toBe(0);
    expect(calculateStreak(['2026-12-07', '2026-12-05'], today)).toBe(1);
  });

  it('ignores duplicates and order', () => {
    expect(calculateStreak(['2026-12-05', '2026-12-07', '2026-12-06', '2026-12-07'], today)).toBe(3);
  });
});
