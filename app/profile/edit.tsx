import { useState, useEffect } from 'react';
import { View, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Text, TextInput } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { useProfile } from '@/hooks/use-profile';
import { updateProfile, getDaysUntilNameChange } from '@/services/profile';
import { FormScreen } from '@/components/ui/form-screen';
import { LocationFields, EMPTY_LOCATION, locationError, locationTimezone, type LocationValue } from '@/components/location-fields';
import { Spacing, Radius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export default function EditProfileScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { colors } = useTheme();
  const userId = session?.user?.id;
  const { profile, loading, refetch } = useProfile(userId);

  const [displayName, setDisplayName] = useState('');
  const [saving, setSaving] = useState(false);
  const [daysUntilNameChange, setDaysUntilNameChange] = useState(0);
  const [location, setLocation] = useState<LocationValue>(EMPTY_LOCATION);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name ?? '');
    setDaysUntilNameChange(getDaysUntilNameChange(profile.display_name_updated_at ?? null));
    setLocation({
      countryCode: profile.country_code || null,
      countryName: profile.country_name || null,
      stateName: profile.state_name || null,
    });
  }, [profile]);

  const derivedTimezone = locationTimezone(location);
  const nameIsLocked = daysUntilNameChange > 0;

  const save = async () => {
    if (!userId) return;
    if (displayName.trim().length === 0) { Alert.alert('Missing name', 'Please enter a display name.'); return; }
    const locError = location.countryCode ? locationError(location) : null;
    if (locError) { Alert.alert('Missing location', locError); return; }
    setSaving(true);
    // Only send the name when it changed; otherwise the 14-day name cooldown
    // also blocked location-only edits.
    const trimmedName = displayName.trim();
    const nameChanged = trimmedName !== (profile?.display_name ?? '');
    const { error } = await updateProfile({
      id: userId,
      display_name: nameChanged ? trimmedName : undefined,
      country_code: location.countryCode ?? undefined,
      country_name: location.countryName ?? undefined,
      state_name: location.stateName ?? '',
      timezone: derivedTimezone ?? profile?.timezone,
    });
    setSaving(false);
    if (error) { Alert.alert('Failed to save', error); return; }
    await refetch();
    router.back();
  };

  // Warn before a name change: the name then locks for 14 days.
  const handleSave = () => {
    const trimmedName = displayName.trim();
    const nameChanged = trimmedName.length > 0 && trimmedName !== (profile?.display_name ?? '');
    if (!nameChanged) { save(); return; }
    Alert.alert(
      'Change your name?',
      `Your name will be "${trimmedName}". After this you won't be able to change it again for 14 days.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Change name', onPress: () => { save(); } },
      ],
    );
  };

  const inputStyle = {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    fontSize: FontSize.md,
    marginBottom: Spacing.sm,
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

      <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.xxl }}>Edit profile</Text>

      <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: 6 }}>Display name</Text>
      <TextInput
        style={[inputStyle, nameIsLocked && { backgroundColor: colors.backgroundSecondary, color: colors.textTertiary }]}
        placeholder="Your name"
        placeholderTextColor={colors.textTertiary}
        value={displayName}
        onChangeText={setDisplayName}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={50}
        editable={!nameIsLocked}
      />
      {!nameIsLocked && (
        <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary, marginBottom: Spacing.md, marginTop: 4 }}>
          You can change your name once every 14 days.
        </Text>
      )}
      {nameIsLocked && (
        <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary, marginBottom: Spacing.md, marginTop: 4 }}>
          🔒 You can change your name again in {daysUntilNameChange} day{daysUntilNameChange === 1 ? '' : 's'}.
        </Text>
      )}

      <View style={{ marginTop: Spacing.sm }}>
        <LocationFields value={location} onChange={setLocation} />
      </View>

      <TouchableOpacity
        style={{ backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center', marginTop: Spacing.sm, opacity: saving ? 0.6 : 1 }}
        onPress={handleSave}
        disabled={saving}
      >
        {saving
          ? <ActivityIndicator color={colors.textOnPrimary} />
          : <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Save changes</Text>
        }
      </TouchableOpacity>
    </FormScreen>
  );
}
