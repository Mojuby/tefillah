import { useEffect, useMemo, useState } from 'react';
import {
  View,
  Modal,
  Pressable,
  FlatList,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { KeyboardEvents } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '@/components/ui/app-text';
import { useTheme } from '@/hooks/use-theme';
import { filterItems, type SearchableItem } from '@/utils/search';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export interface SelectItem extends SearchableItem {
  /** Shown before the label, e.g. a flag emoji. */
  leading?: string;
}

interface SelectSheetProps<T extends SelectItem> {
  visible: boolean;
  title: string;
  items: T[];
  selectedKey?: string | null;
  /** Keys shown at the top of the list while the search box is empty. */
  pinnedKeys?: string[];
  searchPlaceholder?: string;
  onSelect: (item: T) => void;
  onClose: () => void;
}

/**
 * A searchable bottom sheet for picking one item from a long list.
 *
 * Replaces react-native-country-picker-modal, which on Android drew a
 * full-screen modal under the status bar, downloaded its country list from
 * the internet at runtime (so search could show nothing), and lived inside a
 * 0x0 view where taps on rows were lost.
 *
 * Android notes:
 * - statusBarTranslucent + navigationBarTranslucent let the dim backdrop
 *   cover the whole screen under edge-to-edge; the sheet itself keeps clear
 *   of the status bar and gesture bar using the safe-area insets.
 * - keyboardShouldPersistTaps="handled" makes the first tap on a row select
 *   it, instead of only closing the keyboard.
 * - The list is padded by the keyboard height so the last rows can still be
 *   scrolled into view while typing.
 */
export function SelectSheet<T extends SelectItem>({
  visible,
  title,
  items,
  selectedKey,
  pinnedKeys,
  searchPlaceholder = 'Search',
  onSelect,
  onClose,
}: SelectSheetProps<T>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const keyboardHeight = useKeyboardHeight(visible);

  // Start fresh each time the sheet opens.
  useEffect(() => {
    if (visible) setQuery('');
  }, [visible]);

  const data = useMemo(() => {
    if (query.trim()) return filterItems(items, query);
    if (!pinnedKeys?.length) return items;
    const pinned = pinnedKeys
      .map((k) => items.find((i) => i.key === k))
      .filter((i): i is T => !!i);
    return [...pinned, ...items.filter((i) => !pinnedKeys.includes(i.key))];
  }, [items, query, pinnedKeys]);

  // Leave a strip of backdrop above the sheet so it reads as a sheet and
  // never runs under the status bar.
  const sheetHeight = Math.round((windowHeight - insets.top) * 0.85);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' }}
      />

      {/* paddingTop keeps the sheet below the status bar even if Android
          resizes the window for the keyboard; the sheet then shrinks
          (flexShrink) rather than sliding up under the status bar. */}
      <View pointerEvents="box-none" style={{ flex: 1, justifyContent: 'flex-end', paddingTop: insets.top + Spacing.xl }}>
        <View
          style={{
            height: sheetHeight,
            flexShrink: 1,
            backgroundColor: colors.background,
            borderTopLeftRadius: Radius.xl,
            borderTopRightRadius: Radius.xl,
            overflow: 'hidden',
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: Spacing.sm }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Layout.screenPaddingH, paddingTop: Spacing.md, paddingBottom: Spacing.sm }}>
            <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: colors.text }}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: Layout.screenPaddingH, marginBottom: Spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md, backgroundColor: colors.backgroundAlt, paddingHorizontal: Spacing.md }}>
            <Ionicons name="search" size={18} color={colors.textTertiary} />
            <TextInput
              style={{ flex: 1, paddingHorizontal: Spacing.sm, paddingVertical: 12, fontSize: FontSize.md, color: colors.text }}
              placeholder={searchPlaceholder}
              placeholderTextColor={colors.textTertiary}
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={() => {
                if (data.length === 1) onSelect(data[0]);
              }}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
              </Pressable>
            )}
          </View>

          <FlatList
            data={data}
            keyExtractor={(item) => item.key}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            initialNumToRender={20}
            contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, Spacing.lg) + keyboardHeight }}
            ListEmptyComponent={
              <Text style={{ textAlign: 'center', color: colors.textSecondary, fontSize: FontSize.md, padding: Spacing.xl }}>
                No matches for “{query.trim()}”
              </Text>
            }
            renderItem={({ item }) => {
              const selected = item.key === selectedKey;
              return (
                <Pressable
                  onPress={() => onSelect(item)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  android_ripple={{ color: colors.borderLight }}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: Layout.screenPaddingH,
                    paddingVertical: 14,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.borderLight,
                    backgroundColor: selected ? colors.backgroundSecondary : pressed && Platform.OS === 'ios' ? colors.borderLight : 'transparent',
                  })}
                >
                  {item.leading ? <Text style={{ fontSize: 22, marginRight: Spacing.md }}>{item.leading}</Text> : null}
                  <Text style={{ flex: 1, fontSize: FontSize.md, color: colors.text }}>{item.label}</Text>
                  {selected && <Ionicons name="checkmark" size={20} color={colors.primary} />}
                </Pressable>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

/**
 * Height of the on-screen keyboard while `active`, else 0. Uses
 * keyboard-controller's events, which also fire for keyboards shown over a
 * Modal (edge-to-edge Android no longer resizes Modals for the keyboard).
 */
function useKeyboardHeight(active: boolean): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (!active) {
      setHeight(0);
      return;
    }
    const show = KeyboardEvents.addListener('keyboardDidShow', (e) => setHeight(e.height));
    const hide = KeyboardEvents.addListener('keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [active]);
  return height;
}
