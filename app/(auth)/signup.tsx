import { useState, useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  FlatList,
  Modal,
} from 'react-native';
import { Text, TextInput } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import CountryPicker, {
  Country,
  CountryCode,
  CountryModalProvider,
} from 'react-native-country-picker-modal';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { createProfile } from '@/services/profile';
import {
  getTimezone,
  needsStatePicker,
  getStates,
  StateTimezone,
} from '@/lib/timezone-data';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export default function SignupScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const { colors } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [countryPickerVisible, setCountryPickerVisible] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);

  const [stateSearch, setStateSearch] = useState('');
  const [selectedState, setSelectedState] = useState<StateTimezone | null>(null);
  const [stateModalVisible, setStateModalVisible] = useState(false);

  const filteredStates = useMemo(() => {
    if (!selectedCountry) return [];
    const states = getStates(selectedCountry.cca2 as string);
    if (!stateSearch) return states;
    const q = stateSearch.toLowerCase();
    return states.filter((s) => s.name.toLowerCase().includes(q));
  }, [selectedCountry, stateSearch]);

  const handleSelectCountry = (country: Country) => {
    setSelectedCountry(country);
    setCountryPickerVisible(false);
    setSelectedState(null);
    setStateSearch('');
    if (needsStatePicker(country.cca2 as string)) {
      setStateModalVisible(true);
    }
  };

  const handleSelectState = (state: StateTimezone) => {
    setSelectedState(state);
    setStateSearch('');
    setStateModalVisible(false);
  };

  const derivedTimezone = useMemo(() => {
    if (!selectedCountry) return null;
    return getTimezone(selectedCountry.cca2 as string, selectedState?.name);
  }, [selectedCountry, selectedState]);

  const handleSignUp = async () => {
    if (!email || !password || !confirmPassword) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Password mismatch', 'Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak password', 'Password must be at least 6 characters.');
      return;
    }
    if (!selectedCountry) {
      Alert.alert('Missing location', 'Please select your country.');
      return;
    }
    if (needsStatePicker(selectedCountry.cca2 as string) && !selectedState) {
      Alert.alert('Missing location', 'Please select your state or region.');
      return;
    }

    setLoading(true);
    const { error: signUpError, userId } = await signUp({ email, password });

    if (signUpError) {
      setLoading(false);
      Alert.alert('Sign up failed', signUpError.message);
      return;
    }

    if (userId && selectedCountry) {
      const timezone = getTimezone(
        selectedCountry.cca2 as string,
        selectedState?.name
      );
      const { error: profileError } = await createProfile({
        id: userId,
        country_code: selectedCountry.cca2 as string,
        country_name: selectedCountry.name as string,
        state_name: selectedState?.name ?? '',
        timezone,
      });
      if (profileError) {
        console.warn('[Tefillah] Profile save failed:', profileError);
      }
    }

    setLoading(false);
    router.replace('/(auth)/verify-email');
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

  const FormHeader = (
    <View style={{ paddingHorizontal: Layout.screenPaddingH, paddingTop: Spacing.huge, paddingBottom: Spacing.xxxl }}>
      <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.xxl }}>
        Create account
      </Text>

      <TextInput
        style={inputStyle}
        placeholder="Email"
        placeholderTextColor={colors.textTertiary}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />

      {/* Password */}
      <View style={{ marginBottom: Spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md, backgroundColor: colors.backgroundAlt }}>
          <TextInput
            style={{ flex: 1, paddingHorizontal: Spacing.lg, paddingVertical: 14, fontSize: FontSize.md, color: colors.text }}
            placeholder="Password"
            placeholderTextColor={colors.textTertiary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoComplete="new-password"
          />
          <TouchableOpacity style={{ paddingHorizontal: Spacing.md }} onPress={() => setShowPassword((prev) => !prev)}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Confirm password */}
      <View style={{ marginBottom: Spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md, backgroundColor: colors.backgroundAlt }}>
          <TextInput
            style={{ flex: 1, paddingHorizontal: Spacing.lg, paddingVertical: 14, fontSize: FontSize.md, color: colors.text }}
            placeholder="Confirm password"
            placeholderTextColor={colors.textTertiary}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showConfirmPassword}
            autoComplete="new-password"
          />
          <TouchableOpacity style={{ paddingHorizontal: Spacing.md }} onPress={() => setShowConfirmPassword((prev) => !prev)}>
            <Ionicons name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Country picker */}
      <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: 6, marginTop: Spacing.xs }}>
        Country
      </Text>
      <TouchableOpacity
        style={[inputStyle, { marginBottom: Spacing.md }]}
        onPress={() => setCountryPickerVisible(true)}
      >
        <Text style={{ fontSize: FontSize.md, color: selectedCountry ? colors.text : colors.textTertiary }}>
          {selectedCountry ? (selectedCountry.name as string) : 'Select your country'}
        </Text>
      </TouchableOpacity>

      <View style={{ width: 0, height: 0, overflow: 'hidden' }}>
        <CountryModalProvider>
          <CountryPicker
            visible={countryPickerVisible}
            onSelect={handleSelectCountry}
            onClose={() => setCountryPickerVisible(false)}
            countryCode={(selectedCountry?.cca2 ?? 'NG') as CountryCode}
            withFilter
            withModal
            preferredCountries={['NG']}
            withAlphaFilter
            renderFlagButton={() => <View />}
          />
        </CountryModalProvider>
      </View>

      {/* State picker */}
      {selectedCountry && needsStatePicker(selectedCountry.cca2 as string) && (
        <>
          <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: 6 }}>
            State / Region
          </Text>
          <TouchableOpacity
            style={[inputStyle, { marginBottom: Spacing.md }]}
            onPress={() => setStateModalVisible(true)}
          >
            <Text style={{ fontSize: FontSize.md, color: selectedState ? colors.text : colors.textTertiary }}>
              {selectedState ? selectedState.name : 'Select your state'}
            </Text>
          </TouchableOpacity>
        </>
      )}

      {/* Derived timezone */}
      {derivedTimezone && (
        <View style={{ backgroundColor: colors.backgroundSecondary, borderRadius: Radius.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, marginBottom: Spacing.xl }}>
          <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary }}>🕐 {derivedTimezone}</Text>
        </View>
      )}

      <TouchableOpacity
        style={{ backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center', marginBottom: Spacing.lg, marginTop: Spacing.sm, opacity: loading ? 0.6 : 1 }}
        onPress={handleSignUp}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color={colors.textOnPrimary} />
          : <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Create account</Text>
        }
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
        <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary, textAlign: 'center' }}>
          Already have an account? Sign in
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <FlatList
        data={[]}
        renderItem={null}
        ListHeaderComponent={FormHeader}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      />

      {/* State picker modal */}
      <Modal
        visible={stateModalVisible}
        animationType="slide"
        onRequestClose={() => setStateModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: Platform.OS === 'ios' ? 60 : 24 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Layout.screenPaddingH, paddingBottom: Spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.borderLight }}>
            <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: colors.text }}>
              Select state / region
            </Text>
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
                onPress={() => handleSelectState(item)}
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