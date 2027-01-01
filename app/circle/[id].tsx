import { useState, useEffect } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Share,
  RefreshControl,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { useCircleDetail } from '@/hooks/use-circle-detail';
import { sendNudge, regenerateInviteToken, leaveCircle, markOwnerNotified, removeMember } from '@/services/circle';
import { CircleMember } from '@/types/circle';
import { buildInviteLink } from '@/utils/invite';
import { ColorTokens } from '@/constants/colors';
import { Spacing, Radius, Shadow, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function getInitials(displayName: string | null): string {
  if (!displayName) return '??';
  const parts = displayName.trim().split(' ');
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return displayName.slice(0, 2).toUpperCase();
}

function MemberRow({ member, isCurrentUser, isCreator, onNudge, nudging, onRemove, removing, colors }: {
  member: CircleMember; isCurrentUser: boolean; isCreator: boolean; onNudge: () => void; nudging: boolean; onRemove?: () => void; removing: boolean; colors: ColorTokens;
}) {
  const canNudge = !isCurrentUser && !member.prayed_today && !member.nudged_today;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.borderLight, gap: Spacing.md }}>
      <View style={{ width: 44, height: 44, borderRadius: Radius.full, backgroundColor: member.prayed_today ? colors.primary : colors.backgroundSecondary, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: member.prayed_today ? colors.textOnPrimary : colors.textSecondary }}>
          {getInitials(member.display_name)}
        </Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: colors.text, marginBottom: 2 }}>
          {isCurrentUser ? 'You' : member.display_name ?? 'Member'}{isCreator ? ' 👑' : ''}
        </Text>
        <Text style={{ fontSize: FontSize.sm, color: member.prayed_today ? colors.success : colors.textTertiary }}>
          {member.prayed_today ? 'Prayed today' : 'Not yet'}
        </Text>
      </View>

      {canNudge && (
        <TouchableOpacity
          style={{ borderWidth: 1, borderColor: colors.primary, borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 6 }}
          onPress={onNudge}
          disabled={nudging}
        >
          {nudging
            ? <ActivityIndicator size="small" color={colors.primary} />
            : <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.primary }}>Nudge 👋</Text>
          }
        </TouchableOpacity>
      )}

      {member.nudged_today && !isCurrentUser && (
        <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary }}>Nudged</Text>
      )}

      {onRemove && (
        <TouchableOpacity onPress={onRemove} disabled={removing} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${member.display_name ?? 'member'}`}>
          {removing
            ? <ActivityIndicator size="small" color={colors.error} />
            : <Text style={{ fontSize: FontSize.sm, color: colors.error }}>Remove</Text>
          }
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function CircleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { session } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const userId = session?.user?.id ?? '';
  const { circle, members, invite, loading, error, refetch } = useCircleDetail(id, userId);
  const [nudgingUserId, setNudgingUserId] = useState<string | null>(null);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const isCreator = circle?.created_by === userId;
  const inviteLink = invite ? buildInviteLink(invite.token) : null;

  useEffect(() => {
    if (!circle || !userId) return;
    if (circle.created_by === userId && circle.new_owner_notified === false) {
      Alert.alert(
        'You are now the circle owner 👑',
        `The previous owner left "${circle.name}". You are now responsible for managing this circle.`,
        [
          {
            text: 'Got it',
            onPress: () => markOwnerNotified(circle.id),
          },
        ]
      );
    }
  }, [circle, userId]);

  const handleShareInvite = async () => {
    if (!inviteLink) return;
    await Share.share({ message: `Join my prayer circle on Tefillah: ${inviteLink}` });
  };

  const handleCopyInvite = async () => {
    if (!inviteLink) return;
    await Clipboard.setStringAsync(inviteLink);
    Alert.alert('Copied', 'Invite link copied to clipboard.');
  };

  const handleRegenerateToken = async () => {
    if (!circle) return;
    Alert.alert('Regenerate invite link?', 'The old link will stop working immediately.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Regenerate', style: 'destructive',
        onPress: async () => {
          setRegenerating(true);
          const { error } = await regenerateInviteToken(circle.id);
          setRegenerating(false);
          if (error) { Alert.alert('Failed', error); return; }
          refetch();
        },
      },
    ]);
  };

  const handleNudge = async (toUserId: string) => {
    if (!circle) return;
    setNudgingUserId(toUserId);
    const { error } = await sendNudge({ circleId: circle.id, toUserId });
    setNudgingUserId(null);
    if (error === 'already_nudged') { Alert.alert('Already nudged', 'You already nudged this person today.'); return; }
    if (error) { Alert.alert('Failed', error); return; }
    refetch();
  };

  const handleRemove = (member: CircleMember) => {
    if (!circle) return;
    const name = member.display_name ?? 'this member';
    Alert.alert(
      `Remove ${name}?`,
      `They will no longer see this circle. Your invite link will be replaced, so they can't use the old one to come back.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove', style: 'destructive',
          onPress: async () => {
            setRemovingUserId(member.user_id);
            const { error } = await removeMember({ circleId: circle.id, userId: member.user_id });
            setRemovingUserId(null);
            if (error) { Alert.alert('Could not remove', error); return; }
            refetch();
          },
        },
      ]
    );
  };

  const handleLeave = () => {
    if (!circle) return;

    const isLastMember = members.length === 1;
    const willTransfer = isCreator && members.length > 1;

    let message = 'You will be removed from this circle.';
    if (isLastMember) {
      message = 'You are the only member. Leaving will permanently delete this circle.';
    } else if (willTransfer) {
      message = 'As the owner, leaving will transfer ownership to the longest-standing member. Your prayer data will not be affected.';
    } else {
      message = 'You will be removed from this circle. Your prayer data will not be affected.';
    }

    Alert.alert(
      'Leave circle?',
      message,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            setLeaving(true);
            const { error } = await leaveCircle(circle.id);
            setLeaving(false);
            if (error) { Alert.alert('Failed to leave', error); return; }
            router.back();
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error || !circle) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.semibold, color: colors.text, marginBottom: Spacing.md }}>Failed to load circle.</Text>
        <TouchableOpacity onPress={refetch}>
          <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const inviteExpired = !invite || new Date(invite.expires_at) < new Date();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={members}
        keyExtractor={(item) => item.user_id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingHorizontal: Layout.screenPaddingH, paddingTop: insets.top + Spacing.xl, paddingBottom: insets.bottom + Spacing.xxxl }}
        ListHeaderComponent={
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.lg }}>
              <TouchableOpacity onPress={() => router.back()}>
                <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>← Back</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleLeave} disabled={leaving}>
                {leaving
                  ? <ActivityIndicator size="small" color={colors.error} />
                  : <Text style={{ fontSize: FontSize.md, color: colors.error, fontWeight: FontWeight.semibold }}>Leave</Text>
                }
              </TouchableOpacity>
            </View>

            <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: 4 }}>{circle.name}</Text>
            <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary, marginBottom: Spacing.xl }}>
              {members.length} / {circle.max_members} members
            </Text>

            {isCreator && (
              <View style={{ backgroundColor: colors.surface, borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.xl, borderWidth: 1, borderColor: colors.borderLight, ...Shadow.sm, shadowColor: colors.shadow }}>
                <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary, marginBottom: Spacing.md }}>
                  Invite link{inviteExpired ? ' (expired)' : ''}
                </Text>
                <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                  {[
                    { label: 'Share', action: handleShareInvite, disabled: inviteExpired },
                    { label: 'Copy', action: handleCopyInvite, disabled: inviteExpired },
                    { label: inviteExpired ? 'New link' : 'Regenerate', action: handleRegenerateToken, disabled: regenerating },
                  ].map(({ label, action, disabled }) => (
                    <TouchableOpacity
                      key={label}
                      style={{ borderWidth: 1, borderColor: colors.border, borderRadius: Radius.sm, paddingHorizontal: 14, paddingVertical: Spacing.sm, backgroundColor: colors.backgroundAlt, opacity: disabled ? 0.5 : 1 }}
                      onPress={action}
                      disabled={disabled}
                    >
                      <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.text }}>{label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <Text style={{ fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: colors.text, marginBottom: Spacing.sm }}>Members</Text>
          </View>
        }
        renderItem={({ item }) => (
          <MemberRow
            member={item}
            isCurrentUser={item.user_id === userId}
            isCreator={item.user_id === circle.created_by}
            onNudge={() => handleNudge(item.user_id)}
            nudging={nudgingUserId === item.user_id}
            onRemove={isCreator && item.user_id !== userId ? () => handleRemove(item) : undefined}
            removing={removingUserId === item.user_id}
            colors={colors}
          />
        )}
      />
    </View>
  );
}