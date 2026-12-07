import { useState, useCallback, useEffect } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Text, TextInput } from '@/components/ui/app-text';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { useCircles } from '@/hooks/use-circles';
import { createCircle } from '@/services/circle';
import { CircleWithMemberCount } from '@/types/circle';
import { ColorTokens } from '@/constants/colors';
import { Spacing, Radius, Shadow, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

function CircleCard({ circle, onPress, colors }: { circle: CircleWithMemberCount; onPress: () => void; colors: ColorTokens }) {
  return (
    <TouchableOpacity
      style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: Radius.lg, padding: Spacing.xl, marginBottom: Spacing.md, borderWidth: 1, borderColor: colors.borderLight, ...Shadow.sm, shadowColor: colors.shadow }}
      onPress={onPress}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.semibold, color: colors.text, marginBottom: 4 }}>{circle.name}</Text>
        <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary }}>{circle.member_count} / 10 members</Text>
      </View>
      <Text style={{ fontSize: 20, color: colors.textTertiary }}>›</Text>
    </TouchableOpacity>
  );
}

export default function CircleScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { colors } = useTheme();
  const userId = session?.user?.id;
  const { circles, loading, refetch } = useCircles(userId);
  const { refetch: refetchSignal } = useLocalSearchParams<{ refetch?: string }>();

  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [circleName, setCircleName] = useState('');
  const [creating, setCreating] = useState(false);

  // Refetch on tab focus
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  // Refetch when returning from leave/disband
  useEffect(() => {
    if (refetchSignal) {
      refetch();
      router.setParams({ refetch: undefined });
    }
  }, [refetchSignal, refetch, router]);

  const handleCreate = async () => {
    if (!circleName.trim()) { Alert.alert('Missing name', 'Please enter a name for your circle.'); return; }
    if (!userId) return;

    setCreating(true);
    const { data, error } = await createCircle({ name: circleName, userId });
    setCreating(false);

    if (error) { Alert.alert('Failed to create circle', error); return; }

    setCircleName('');
    setCreateModalVisible(false);
    refetch();
    if (data) router.push(`/circle/${data.id}` as any);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={circles}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingHorizontal: Layout.screenPaddingH, paddingTop: Spacing.huge, paddingBottom: Spacing.xxxl }}
        ListHeaderComponent={
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xl }}>
            <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text }}>My Circles</Text>
            <TouchableOpacity
              style={{ backgroundColor: colors.primary, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, borderRadius: Radius.full }}
              onPress={() => setCreateModalVisible(true)}
            >
              <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.sm, fontWeight: FontWeight.semibold }}>+ New</Text>
            </TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={{ paddingTop: 60, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <View style={{ paddingTop: 60, alignItems: 'center', gap: Spacing.sm }}>
              <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.semibold, color: colors.text }}>No circles yet</Text>
              <Text style={{ fontSize: FontSize.md, color: colors.textTertiary, textAlign: 'center', lineHeight: 22 }}>
                Create a circle and invite others to pray together.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <CircleCard circle={item} colors={colors} onPress={() => router.push(`/circle/${item.id}` as any)} />
        )}
      />

      <Modal visible={createModalVisible} animationType="slide" transparent onRequestClose={() => setCreateModalVisible(false)}>
        <KeyboardAvoidingView
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl, padding: Spacing.xl, paddingBottom: Spacing.xxxl }}>
            <Text style={{ fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.xl }}>New circle</Text>
            <TextInput
              style={{ borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.lg, paddingVertical: 14, fontSize: FontSize.md, marginBottom: Spacing.lg, color: colors.text, backgroundColor: colors.backgroundAlt }}
              placeholder="Circle name"
              placeholderTextColor={colors.textTertiary}
              value={circleName}
              onChangeText={setCircleName}
              autoFocus
              maxLength={50}
            />
            <TouchableOpacity
              style={{ backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center', marginBottom: Spacing.md, opacity: creating ? 0.6 : 1 }}
              onPress={handleCreate}
              disabled={creating}
            >
              {creating
                ? <ActivityIndicator color={colors.textOnPrimary} />
                : <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Create circle</Text>
              }
            </TouchableOpacity>
            <TouchableOpacity
              style={{ paddingVertical: 14, alignItems: 'center' }}
              onPress={() => { setCircleName(''); setCreateModalVisible(false); }}
            >
              <Text style={{ color: colors.textSecondary, fontSize: FontSize.md }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}