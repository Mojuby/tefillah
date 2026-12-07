import { formatDaysSummary, formatTime } from '@/types/reminder';

describe('reminder formatting', () => {
  it('formats 24h times as 12h', () => {
    expect(formatTime('00:05')).toBe('12:05 AM');
    expect(formatTime('12:00')).toBe('12:00 PM');
    expect(formatTime('18:30')).toBe('6:30 PM');
  });

  it('summarises days', () => {
    expect(formatDaysSummary([1, 2, 3, 4, 5, 6, 7])).toBe('Daily');
    expect(formatDaysSummary([])).toBe('No days selected');
    expect(formatDaysSummary([3, 1])).toBe('Mon, Wed');
  });
});
