import { useState, useCallback, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { Text, TextInput } from '@/components/ui/app-text';
import { useFocusEffect } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { useProfile } from '@/hooks/use-profile';
import { DEVICE_TIMEZONE } from '@/utils/date';
import { useGoal } from '@/hooks/use-goal';
import { upsertGoal } from '@/services/goal';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Measured } from '@/components/ui/measured';
import { PathScene } from '@/components/illustrations';
import { GoalProgress } from '@/types/goal';
import { ColorTokens } from '@/constants/colors';
import { Spacing, Radius, Shadow, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const OUTER_RADIUS = 100;
const INNER_RADIUS = 68;
const STROKE_WIDTH = 14;
const SIZE = (OUTER_RADIUS + STROKE_WIDTH) * 2;
const CENTER = SIZE / 2;

function ringCircumference(radius: number) { return 2 * Math.PI * radius; }

function ProgressRings({ progress, colors }: { progress: GoalProgress; colors: ColorTokens }) {
  const outerCirc = ringCircumference(OUTER_RADIUS);
  const innerCirc = ringCircumference(INNER_RADIUS);
  const outerDash = outerCirc * Math.min(progress.weeklyDays / progress.weeklyGoal, 1);
  const innerDash = innerCirc * Math.min(progress.dailyMinutes / progress.dailyGoal, 1);
  const bothComplete = progress.dailyComplete && progress.weeklyComplete;
  const eitherComplete = progress.dailyComplete || progress.weeklyComplete;

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xxl }}>
      <Svg width={SIZE} height={SIZE}>
        <Circle cx={CENTER} cy={CENTER} r={OUTER_RADIUS} stroke={colors.borderLight} strokeWidth={STROKE_WIDTH} fill="none" />
        <Circle cx={CENTER} cy={CENTER} r={OUTER_RADIUS} stroke={progress.weeklyComplete ? colors.success : colors.primary} strokeWidth={STROKE_WIDTH} fill="none" strokeDasharray={`${outerDash} ${outerCirc}`} strokeLinecap="round" rotation="-90" origin={`${CENTER}, ${CENTER}`} />
        <Circle cx={CENTER} cy={CENTER} r={INNER_RADIUS} stroke={colors.borderLight} strokeWidth={STROKE_WIDTH} fill="none" />
        <Circle cx={CENTER} cy={CENTER} r={INNER_RADIUS} stroke={progress.dailyComplete ? colors.success : colors.accent} strokeWidth={STROKE_WIDTH} fill="none" strokeDasharray={`${innerDash} ${innerCirc}`} strokeLinecap="round" rotation="-90" origin={`${CENTER}, ${CENTER}`} />
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        {bothComplete ? (
          <><Text style={{ fontSize: 32, marginBottom: 4 }}>🎉</Text><Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.text }}>Goals hit!</Text></>
        ) : eitherComplete ? (
          <><Text style={{ fontSize: 32, marginBottom: 4 }}>✓</Text><Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.text }}>Keep going</Text></>
        ) : (
          <><Text style={{ fontSize: 36, fontWeight: FontWeight.bold, color: colors.timerText }}>{progress.dailyMinutes}</Text><Text style={{ fontSize: FontSize.sm, color: colors.textTertiary }}>min today</Text></>
        )}
      </View>
    </View>
  );
}

function RingLegend({ progress, colors }: { progress: GoalProgress; colors: ColorTokens }) {
  return (
    <View style={{ gap: Spacing.sm, marginBottom: Spacing.xxxl, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
        <View style={{ width: 10, height: 10, borderRadius: Radius.full, backgroundColor: colors.accent }} />
        <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>Daily: {progress.dailyMinutes} / {progress.dailyGoal} min{progress.dailyComplete ? ' ✓' : ''}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
        <View style={{ width: 10, height: 10, borderRadius: Radius.full, backgroundColor: colors.primary }} />
        <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>Weekly: {progress.weeklyDays} / {progress.weeklyGoal} days{progress.weeklyComplete ? ' ✓' : ''}</Text>
      </View>
    </View>
  );
}

function SetGoalModal({ visible, initialDailyMinutes, initialWeeklyDays, onSave, onClose, colors }: {
  visible: boolean; initialDailyMinutes: number; initialWeeklyDays: number;
  onSave: (daily: number, weekly: number) => void; onClose: () => void; colors: ColorTokens;
}) {
  const [daily, setDaily] = useState(initialDailyMinutes.toString());
  const [weekly, setWeekly] = useState(initialWeeklyDays.toString());

  useEffect(() => { setDaily(initialDailyMinutes.toString()); setWeekly(initialWeeklyDays.toString()); }, [visible, initialDailyMinutes, initialWeeklyDays]);

  const handleSave = () => {
    const d = parseInt(daily, 10);
    const w = parseInt(weekly, 10);
    if (!d || d < 1 || d > 480) { Alert.alert('Invalid', 'Daily goal must be between 1 and 480 minutes.'); return; }
    if (!w || w < 1 || w > 7) { Alert.alert('Invalid', 'Weekly goal must be between 1 and 7 days.'); return; }
    onSave(d, w);
  };

  const inputStyle = { borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.lg, paddingVertical: 14, fontSize: FontSize.md, marginBottom: Spacing.md, color: colors.text, backgroundColor: colors.backgroundAlt };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
          <Text style={{ fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.xl }}>Set your goal</Text>
          <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: 6 }}>Daily prayer goal (minutes)</Text>
          <TextInput style={inputStyle} value={daily} onChangeText={setDaily} keyboardType="numeric" maxLength={3} placeholderTextColor={colors.textTertiary} />
          <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: 6, marginTop: Spacing.sm }}>Weekly prayer goal (days per week)</Text>
          <TextInput style={inputStyle} value={weekly} onChangeText={setWeekly} keyboardType="numeric" maxLength={1} placeholderTextColor={colors.textTertiary} />
          <TouchableOpacity style={{ backgroundColor: colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center', marginTop: Spacing.sm, marginBottom: Spacing.md }} onPress={handleSave}>
            <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Save goal</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ paddingVertical: 12, alignItems: 'center' }} onPress={onClose}>
            <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>Cancel</Text>
          </TouchableOpacity>
    </BottomSheet>
  );
}

export default function GoalsScreen() {
  const { session } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const userId = session?.user?.id;
  const { profile } = useProfile(userId);
  const timezone = profile?.timezone ?? DEVICE_TIMEZONE;
  const { goal, progress, loading, refetch } = useGoal(userId, timezone);
  const [modalVisible, setModalVisible] = useState(false);
  const [, setSaving] = useState(false);

  useFocusEffect(useCallback(() => { refetch(); }, [refetch]));

  const handleSaveGoal = async (dailyMinutes: number, weeklyDays: number) => {
    if (!userId) return;
    setSaving(true);
    const { error } = await upsertGoal({ userId, dailyMinutes, weeklyDays });
    setSaving(false);
    if (error) { Alert.alert('Could not save goal', error); return; }
    setModalVisible(false);
    refetch();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: Layout.screenPaddingH, paddingTop: insets.top + Spacing.xl, paddingBottom: Spacing.xxxl }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.lg }}>
        <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text }}>Goals</Text>
        {goal && (
          <TouchableOpacity style={{ borderWidth: 1, borderColor: colors.border, borderRadius: Radius.full, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm }} onPress={() => setModalVisible(true)}>
            <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.text }}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      <Measured style={{ borderRadius: Radius.xxl, overflow: 'hidden', marginBottom: Spacing.xl }}>
        {(w) => (
          <View>
            <PathScene width={w} height={Math.round(w * 0.42)} />
            <Text style={{ position: 'absolute', left: Spacing.lg, top: Spacing.lg, width: w * 0.55, fontSize: FontSize.lg, fontWeight: FontWeight.semibold, color: '#0A363D', lineHeight: 23 }}>
              A little each day, a long way over a year.
            </Text>
          </View>
        )}
      </Measured>

      {loading ? (
        <View style={{ paddingTop: 60, alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : !goal || !progress ? (
        <View style={{ alignItems: 'center', paddingTop: Spacing.lg, gap: Spacing.md }}>
          <Text style={{ fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: colors.text }}>No goal set yet</Text>
          <Text style={{ fontSize: FontSize.md, color: colors.textTertiary, textAlign: 'center', lineHeight: 22, paddingHorizontal: Spacing.lg }}>
            Set a daily and weekly prayer goal to start tracking your progress.
          </Text>
          <TouchableOpacity style={{ backgroundColor: colors.primary, paddingVertical: 16, paddingHorizontal: 40, borderRadius: Radius.full, marginTop: Spacing.sm }} onPress={() => setModalVisible(true)}>
            <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.md, fontWeight: FontWeight.semibold }}>Set my goal</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ProgressRings progress={progress} colors={colors} />
          <RingLegend progress={progress} colors={colors} />
          <View style={{ gap: Spacing.lg }}>
            <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.semibold, color: colors.text }}>This week</Text>
            <View style={{ flexDirection: 'row', gap: Spacing.md }}>
              {[{ value: progress.weeklyDays, label: 'Days prayed' }, { value: progress.weeklyGoal, label: 'Day goal' }, { value: progress.dailyGoal, label: 'Min/day goal' }].map(({ value, label }) => (
                <View key={label} style={{ flex: 1, backgroundColor: colors.surface, borderRadius: Radius.xl, paddingVertical: Spacing.xl, alignItems: 'center', ...Shadow.md, shadowColor: colors.shadow, shadowOpacity: 0.08 }}>
                  <Text style={{ fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: 4 }}>{value}</Text>
                  <Text style={{ fontSize: FontSize.xs, color: colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'center' }}>{label}</Text>
                </View>
              ))}
            </View>
          </View>
        </>
      )}

      <SetGoalModal
        visible={modalVisible}
        initialDailyMinutes={goal?.daily_minutes ?? 15}
        initialWeeklyDays={goal?.weekly_days ?? 5}
        onSave={handleSaveGoal}
        onClose={() => setModalVisible(false)}
        colors={colors}
      />
    </ScrollView>
  );
}