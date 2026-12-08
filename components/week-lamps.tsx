import { View } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { Lamp } from '@/components/illustrations';
import { useTheme } from '@/hooks/use-theme';
import type { DayData } from '@/hooks/use-weekly-prayer-data';
import { Radius, FontSize, FontWeight } from '@/constants/theme';

/**
 * The week as seven lamps: a lamp is lit on each day you prayed, and its
 * flame grows with the minutes you spent. Replaces the old bar chart.
 */
export function WeekLamps({ days, lampSize = 40 }: { days: DayData[]; lampSize?: number }) {
  const { colors } = useTheme();
  const max = Math.max(...days.map((d) => d.minutes), 1);
  const todayIndex = days.findIndex((d) => d.isToday);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }} accessibilityRole="summary">
      {days.map((day, i) => {
        const lit = day.minutes > 0;
        const future = todayIndex >= 0 && i > todayIndex;
        return (
          <View
            key={day.date}
            accessibilityLabel={`${day.label}: ${lit ? `${day.minutes} minutes` : future ? 'upcoming' : 'no prayer'}`}
            style={{
              alignItems: 'center',
              paddingVertical: 8,
              paddingHorizontal: 2,
              borderRadius: Radius.lg,
              backgroundColor: day.isToday ? colors.backgroundSecondary : 'transparent',
              opacity: future ? 0.45 : 1,
              flex: 1,
            }}
          >
            <Lamp size={lampSize} lit={lit} flame={day.minutes / max} />
            <Text style={{ fontSize: FontSize.xs, marginTop: 4, color: day.isToday ? colors.text : colors.textTertiary, fontWeight: day.isToday ? FontWeight.bold : FontWeight.medium }}>
              {day.label.slice(0, 3)}
            </Text>
            <Text style={{ fontSize: FontSize.xs, color: lit ? colors.accent : colors.textTertiary, fontWeight: FontWeight.semibold, marginTop: 1 }}>
              {lit ? `${day.minutes}m` : ' '}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
