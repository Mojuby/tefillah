import { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Text, TextInput } from '@/components/ui/app-text';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { FormScreen } from '@/components/ui/form-screen';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { updateReminder, deleteReminder, getReminders } from '@/services/prayer-reminders';
import { rescheduleReminder, cancelReminderNotifications } from '@/utils/reminder-scheduler';
import { Reminder, DAY_LABELS } from '@/types/reminder';
import { Spacing, Radius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];

export default function EditReminderScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const { colors } = useTheme();
  const userId = session?.user?.id;

  const [reminder, setReminder] = useState<Reminder | null>(null);
  const [title, setTitle] = useState('');
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [isEnabled, setIsEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [time, setTime] = useState(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);

  useEffect(() => {
    async function loadReminder() {
      if (!userId) return;
      const { data } = await getReminders(userId);
      const found = data.find((r: Reminder) => r.id === id);
      if (!found) { Alert.alert('Not found', 'Reminder not found.'); router.back(); return; }
      setReminder(found);
      setTitle(found.title);
      setSelectedDays(found.days_of_week);
      setIsEnabled(found.is_enabled);
      const [h, m] = found.time.split(':').map(Number);
      const d = new Date();
      d.setHours(h, m, 0, 0);
      setTime(d);
      setLoading(false);
    }
    loadReminder();
  }, [id, userId, router]);

  // On Android, open the system clock dialog directly. Rendering the picker
  // component inline there can reopen the dialog or drop the chosen time.
  const openTimePicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: time,
        mode: 'time',
        onChange: (event, selected) => {
          if (event.type === 'set' && selected) setTime(selected);
        },
      });
    } else {
      setShowTimePicker(true);
    }
  };

  const toggleDay = (day: number) => {
    setSelectedDays((prev) => prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]);
  };

  const timeString = `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;

  const handleSave = async () => {
    if (selectedDays.length === 0) { Alert.alert('No days selected', 'Please select at least one day.'); return; }
    if (!reminder) return;
    setSaving(true);
    const reminderTitle = title.trim() || 'Time to pray';
    const newNotificationIds = await rescheduleReminder(reminder.notification_ids, { title: reminderTitle, time: timeString, days_of_week: selectedDays, is_enabled: isEnabled });
    const { error } = await updateReminder({ id: reminder.id, title: reminderTitle, time: timeString, days_of_week: selectedDays, is_enabled: isEnabled, notification_ids: newNotificationIds });
    setSaving(false);
    if (error) { Alert.alert('Failed to save', error); return; }
    router.back();
  };

  const handleDelete = () => {
    if (!reminder) return;
    Alert.alert('Delete reminder', `Delete "${reminder.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await cancelReminderNotifications(reminder.notification_ids);
          await deleteReminder(reminder.id);
          router.back();
        },
      },
    ]);
  };

  const inputStyle = {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    fontSize: FontSize.md,
    marginBottom: Spacing.md,
    backgroundColor: colors.backgroundAlt,
    color: colors.text,
  };

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <FormScreen>
      <TouchableOpacity style={{ marginBottom: Spacing.lg }} onPress={() => router.back()}>
        <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>← Back</Text>
      </TouchableOpacity>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xxl }}>
        <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text }}>Edit reminder</Text>
        <TouchableOpacity onPress={handleDelete}>
          <Text style={{ fontSize: FontSize.md, color: colors.error, fontWeight: FontWeight.semibold }}>Delete</Text>
        </TouchableOpacity>
      </View>

      <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: 6, marginTop: Spacing.sm }}>Title</Text>
      <TextInput style={inputStyle} placeholder="Time to pray" placeholderTextColor={colors.textTertiary} value={title} onChangeText={setTitle} maxLength={50} autoCapitalize="sentences" />

      <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: 6, marginTop: Spacing.sm }}>Time</Text>
      <TouchableOpacity style={inputStyle} onPress={openTimePicker}>
        <Text style={{ fontSize: FontSize.md, color: colors.text }}>
          {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </TouchableOpacity>

      {Platform.OS === 'ios' && showTimePicker && (
        <DateTimePicker
          value={time}
          mode="time"
          display="spinner"
          onChange={(_event, selected?: Date) => {
            if (selected) setTime(selected);
          }}
        />
      )}
      {Platform.OS === 'ios' && showTimePicker && (
        <TouchableOpacity style={{ alignSelf: 'flex-end', paddingVertical: Spacing.sm, paddingHorizontal: Spacing.lg, marginBottom: Spacing.sm }} onPress={() => setShowTimePicker(false)}>
          <Text style={{ fontSize: FontSize.md, color: colors.primary, fontWeight: FontWeight.semibold }}>Done</Text>
        </TouchableOpacity>
      )}

      <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: Spacing.md, marginTop: Spacing.sm }}>Repeat on</Text>
      <View style={{ flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap', marginBottom: Spacing.xl }}>
        {ALL_DAYS.map((day) => {
          const isSelected = selectedDays.includes(day);
          return (
            <TouchableOpacity
              key={day}
              style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: Radius.full, borderWidth: 1.5, borderColor: isSelected ? colors.primary : colors.border, backgroundColor: isSelected ? colors.primary : colors.backgroundAlt }}
              onPress={() => toggleDay(day)}
            >
              <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: isSelected ? colors.textOnPrimary : colors.textSecondary }}>
                {DAY_LABELS[day]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: Spacing.lg, borderTopWidth: 1, borderTopColor: colors.borderLight, marginBottom: Spacing.xxl }}>
        <Text style={{ fontSize: FontSize.md, color: colors.text }}>Enable reminder</Text>
        <Switch value={isEnabled} onValueChange={setIsEnabled} trackColor={{ false: colors.borderLight, true: colors.primary }} thumbColor={colors.textOnPrimary} />
      </View>

      <TouchableOpacity
        style={{ backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center', opacity: saving ? 0.6 : 1 }}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? <ActivityIndicator color={colors.textOnPrimary} /> : <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Save changes</Text>}
      </TouchableOpacity>
    </FormScreen>
  );
}