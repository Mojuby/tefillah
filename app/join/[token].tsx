import { useEffect, useState } from 'react';
import {
  View,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { getCircleInvite, joinCircleWithInvite } from '@/services/circle';
import { CircleInvite } from '@/types/circle';
import { savePendingInvite } from '@/utils/pending-invite';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export default function JoinScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const router = useRouter();
  const { session } = useAuth();
  const { colors } = useTheme();
  const userId = session?.user?.id;

  const [circle, setCircle] = useState<CircleInvite | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchCircle() {
      if (!token) {
        setError('Invalid invite link.');
        setLoading(false);
        return;
      }
      const { data, error } = await getCircleInvite(token);
      if (error) {
        setError(error);
      } else {
        setCircle(data);
      }
      setLoading(false);
    }
    fetchCircle();
  }, [token]);

  const handleJoin = async () => {
    if (!circle || !userId || !token) return;
    setJoining(true);
    const { circleId, error } = await joinCircleWithInvite(token);
    setJoining(false);

    if (error || !circleId) {
      Alert.alert('Failed to join', error ?? 'Please try again.');
      return;
    }
    router.replace(`/circle/${circleId}` as any);
  };

  // Signed out: remember the invite so we can come back here after sign-in.
  const goToAuth = async (path: '/(auth)/login' | '/(auth)/signup') => {
    if (token) await savePendingInvite(token);
    router.replace(path);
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
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Layout.screenPaddingH, backgroundColor: colors.background }}>
        <Text style={{ fontSize: 48, marginBottom: Spacing.lg }}>🔗</Text>
        <Text style={{ fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.sm }}>
          Invalid invite
        </Text>
        <Text style={{ fontSize: FontSize.md, color: colors.textSecondary, textAlign: 'center', marginBottom: Spacing.xxxl, lineHeight: 24 }}>
          {error ?? 'This invite link is not valid.'}
        </Text>
        <TouchableOpacity
          style={{ width: '100%', backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.lg, alignItems: 'center' }}
          onPress={() => router.replace('/(tabs)/circle' as any)}
        >
          <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Go to circles</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Layout.screenPaddingH, backgroundColor: colors.background }}>
      <Text style={{ fontSize: 56, marginBottom: Spacing.lg }}>🤝</Text>
      <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.sm }}>
        You&apos;re invited
      </Text>
      <Text style={{ fontSize: FontSize.md, color: colors.textSecondary, textAlign: 'center', marginBottom: Spacing.xxxl, lineHeight: 24 }}>
        Join <Text style={{ fontWeight: FontWeight.bold, color: colors.text }}>{circle.name}</Text> on Tefillah
      </Text>

      {!userId ? (
        <>
          <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary, textAlign: 'center', marginBottom: Spacing.xl, lineHeight: 20 }}>
            You need to be signed in to join a circle.
          </Text>
          <TouchableOpacity
            style={{ width: '100%', backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.lg, alignItems: 'center', marginBottom: Spacing.md }}
            onPress={() => goToAuth('/(auth)/login')}
          >
            <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Sign in</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ width: '100%', borderWidth: 1, borderColor: colors.border, paddingVertical: 16, borderRadius: Radius.lg, alignItems: 'center', marginBottom: Spacing.md }}
            onPress={() => goToAuth('/(auth)/signup')}
          >
            <Text style={{ color: colors.text, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Create account</Text>
          </TouchableOpacity>
        </>
      ) : (
        <TouchableOpacity
          style={{ width: '100%', backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.lg, alignItems: 'center', marginBottom: Spacing.md, opacity: joining ? 0.6 : 1 }}
          onPress={handleJoin}
          disabled={joining}
        >
          {joining
            ? <ActivityIndicator color={colors.textOnPrimary} />
            : <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Join circle</Text>
          }
        </TouchableOpacity>
      )}

      <TouchableOpacity onPress={() => router.replace('/(tabs)/circle' as any)}>
        <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary }}>Not now</Text>
      </TouchableOpacity>
    </View>
  );
}