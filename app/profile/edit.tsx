import { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  FlatList,
} from 'react-native';
import { Text, TextInput } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { useProfile } from '@/hooks/use-profile';
import { updateProfile, getDaysUntilNameChange } from '@/services/profile';
import { getTimezone, needsStatePicker, getStates, StateTimezone } from '@/lib/timezone-data';
import CountryPicker, { Country, CountryCode, CountryModalProvider } from 'react-native-country-picker-modal';
import { Spacing, Radius, Layout } from '@/constants/spacing';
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
  const [countryPickerVisible, setCountryPickerVisible] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [stateSearch, setStateSearch] = useState('');
  const [selectedState, setSelectedState] = useState<StateTimezone | null>(null);
  const [stateModalVisible, setStateModalVisible] = useState(false);

  const filteredStates = selectedCountry
    ? getStates(selectedCountry.cca2 as string).filter((s) => s.name.toLowerCase().includes(stateSearch.toLowerCase()))
    : [];

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name ?? '');
    setDaysUntilNameChange(getDaysUntilNameChange(profile.display_name_updated_at ?? null));
    if (profile.country_code) {
      setSelectedCountry({ cca2: profile.country_code as CountryCode, name: profile.country_name ?? '' } as Country);
    }
    if (profile.state_name) {
      setSelectedState({ name: profile.state_name, timezone: profile.timezone });
    }
  }, [profile]);

  const handleSelectCountry = (country: Country) => {
    setSelectedCountry(country);
    setCountryPickerVisible(false);
    setSelectedState(null);
    setStateSearch('');
    if (needsStatePicker(country.cca2 as string)) setStateModalVisible(true);
  };

  const derivedTimezone = selectedCountry ? getTimezone(selectedCountry.cca2 as string, selectedState?.name) : null;
  const nameIsLocked = daysUntilNameChange > 0;

  const handleSave = async () => {
    if (!userId) return;
    if (displayName.trim().length === 0) { Alert.alert('Missing name', 'Please enter a display name.'); return; }
    setSaving(true);
    // Only send the name when it changed; otherwise the 14-day name cooldown
    // also blocked location-only edits.
    const trimmedName = displayName.trim();
    const nameChanged = trimmedName !== (profile?.display_name ?? '');
    const { error } = await updateProfile({
      id: userId,
      display_name: nameChanged ? trimmedName : undefined,
      country_code: selectedCountry?.cca2 as string | undefined,
      country_name: selectedCountry?.name as string | undefined,
      state_name: selectedState?.name,
      timezone: derivedTimezone ?? profile?.timezone,
    });
    setSaving(false);
    if (error) { Alert.alert('Failed to save', error); return; }
    await refetch();
    router.back();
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
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <FlatList
        data={[]}
        renderItem={null}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: Layout.screenPaddingH, paddingTop: Spacing.huge, paddingBottom: Spacing.xxxl }}
        ListHeaderComponent={
          <View>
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
            {nameIsLocked && (
              <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary, marginBottom: Spacing.md, marginTop: 4 }}>
                🔒 You can change your name again in {daysUntilNameChange} day{daysUntilNameChange === 1 ? '' : 's'}.
              </Text>
            )}

            <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: 6, marginTop: Spacing.sm }}>Country</Text>
            <TouchableOpacity style={[inputStyle, { marginBottom: Spacing.md }]} onPress={() => setCountryPickerVisible(true)}>
              <Text style={{ fontSize: FontSize.md, color: selectedCountry ? colors.text : colors.textTertiary }}>
                {selectedCountry ? (selectedCountry.name as string) : 'Select country'}
              </Text>
            </TouchableOpacity>

            <View style={{ width: 0, height: 0, overflow: 'hidden' }}>
              <CountryModalProvider>
                <CountryPicker visible={countryPickerVisible} onSelect={handleSelectCountry} onClose={() => setCountryPickerVisible(false)} countryCode={(selectedCountry?.cca2 ?? 'NG') as CountryCode} withFilter withModal preferredCountries={['NG']} withAlphaFilter renderFlagButton={() => <View />} />
              </CountryModalProvider>
            </View>

            {selectedCountry && needsStatePicker(selectedCountry.cca2 as string) && (
              <>
                <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: 6 }}>State / Region</Text>
                <TouchableOpacity style={[inputStyle, { marginBottom: Spacing.md }]} onPress={() => setStateModalVisible(true)}>
                  <Text style={{ fontSize: FontSize.md, color: selectedState ? colors.text : colors.textTertiary }}>
                    {selectedState ? selectedState.name : 'Select state'}
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {derivedTimezone && (
              <View style={{ backgroundColor: colors.backgroundSecondary, borderRadius: Radius.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, marginBottom: Spacing.xl }}>
                <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary }}>🕐 {derivedTimezone}</Text>
              </View>
            )}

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
          </View>
        }
      />

      <Modal visible={stateModalVisible} animationType="slide" onRequestClose={() => setStateModalVisible(false)}>
        <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: Platform.OS === 'ios' ? 60 : 24 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Layout.screenPaddingH, paddingBottom: Spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.borderLight }}>
            <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: colors.text }}>Select state / region</Text>
            <TouchableOpacity onPress={() => setStateModalVisible(false)}>
              <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={{ borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.lg, paddingVertical: 14, fontSize: FontSize.md, margin: Spacing.lg, color: colors.text, backgroundColor: colors.backgroundAlt }}
            placeholder="Search..."
            placeholderTextColor={colors.textTertiary}
            value={stateSearch}
            onChangeText={setStateSearch}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
          />

          <FlatList
            data={filteredStates}
            keyExtractor={(item) => item.name}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity
                style={{ paddingHorizontal: Layout.screenPaddingH, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.borderLight }}
                onPress={() => { setSelectedState(item); setStateSearch(''); setStateModalVisible(false); }}
              >
                <Text style={{ fontSize: FontSize.md, color: colors.text }}>{item.name}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}