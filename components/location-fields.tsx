import { useMemo, useState } from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/app-text';
import { SelectSheet, type SelectItem } from '@/components/ui/select-sheet';
import { useTheme } from '@/hooks/use-theme';
import { COUNTRIES, COUNTRY_ALIASES, flagEmoji } from '@/lib/countries';
import { getStates, getTimezone, needsStatePicker } from '@/lib/timezone-data';
import { Spacing, Radius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export interface LocationValue {
  countryCode: string | null;
  countryName: string | null;
  stateName: string | null;
}

export const EMPTY_LOCATION: LocationValue = { countryCode: null, countryName: null, stateName: null };

/** Timezone for a location, or null until a country is chosen. */
export function locationTimezone(value: LocationValue): string | null {
  if (!value.countryCode) return null;
  return getTimezone(value.countryCode, value.stateName ?? undefined);
}

/** Error message if the location is incomplete, else null. */
export function locationError(value: LocationValue): string | null {
  if (!value.countryCode) return 'Please select your country.';
  if (needsStatePicker(value.countryCode) && !value.stateName) return 'Please select your state or region.';
  return null;
}

const COUNTRY_ITEMS: SelectItem[] = COUNTRIES.map((c) => ({
  key: c.code,
  label: c.name,
  leading: flagEmoji(c.code),
  keywords: `${c.code} ${COUNTRY_ALIASES[c.code] ?? ''}`,
}));

interface LocationFieldsProps {
  value: LocationValue;
  onChange: (value: LocationValue) => void;
}

/** Country (and, where a country spans timezones, state) fields with the derived timezone. */
export function LocationFields({ value, onChange }: LocationFieldsProps) {
  const { colors } = useTheme();
  const [sheet, setSheet] = useState<'country' | 'state' | null>(null);

  const stateItems = useMemo<SelectItem[]>(
    () => (value.countryCode ? getStates(value.countryCode).map((s) => ({ key: s.name, label: s.name })) : []),
    [value.countryCode],
  );
  const showState = !!value.countryCode && needsStatePicker(value.countryCode);
  const timezone = locationTimezone(value);

  const field = (label: string, text: string | null, placeholder: string, onPress: () => void, leading?: string) => (
    <View style={{ marginBottom: Spacing.md }}>
      <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: 6 }}>{label}</Text>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${text ?? placeholder}`}
        style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.lg, paddingVertical: 14, backgroundColor: colors.backgroundAlt }}
      >
        {text && leading ? <Text style={{ fontSize: 18, marginRight: Spacing.sm }}>{leading}</Text> : null}
        <Text style={{ flex: 1, fontSize: FontSize.md, color: text ? colors.text : colors.textTertiary }}>{text ?? placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.textTertiary} />
      </Pressable>
    </View>
  );

  return (
    <View>
      {field('Country', value.countryName, 'Select your country', () => setSheet('country'), value.countryCode ? flagEmoji(value.countryCode) : undefined)}
      {showState && field('State / Region', value.stateName, 'Select your state', () => setSheet('state'))}

      {timezone && (
        <View style={{ backgroundColor: colors.backgroundSecondary, borderRadius: Radius.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, marginBottom: Spacing.lg }}>
          <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary }}>🕐 Your timezone: {timezone}</Text>
        </View>
      )}

      <SelectSheet
        visible={sheet === 'country'}
        title="Select your country"
        searchPlaceholder="Search countries"
        items={COUNTRY_ITEMS}
        selectedKey={value.countryCode}
        pinnedKeys={['NG']}
        onClose={() => setSheet(null)}
        onSelect={(item) => {
          const next: LocationValue = { countryCode: item.key, countryName: item.label, stateName: null };
          if (item.key === value.countryCode) next.stateName = value.stateName;
          onChange(next);
          setSheet(null);
          // Countries spanning several timezones go straight on to the state
          // list, once the country sheet has slid away (iOS can't present one
          // modal while another is closing).
          if (needsStatePicker(item.key) && !next.stateName) {
            setTimeout(() => setSheet('state'), 350);
          }
        }}
      />

      <SelectSheet
        visible={sheet === 'state'}
        title="Select your state or region"
        searchPlaceholder="Search states"
        items={stateItems}
        selectedKey={value.stateName}
        onClose={() => setSheet(null)}
        onSelect={(item) => {
          onChange({ ...value, stateName: item.key });
          setSheet(null);
        }}
      />
    </View>
  );
}
