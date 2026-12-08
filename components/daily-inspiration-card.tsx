import { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
import { Ionicons } from '@expo/vector-icons';
import { Measured } from '@/components/ui/measured';
import { StillWatersScene } from '@/components/illustrations';
import { ThemeColors, Spacing, Radius, FontSize, FontWeight } from '@/constants/theme';

const INSPIRATIONS = [
  {
    text: "Be still, and know that I am God.",
    source: "Psalm 46:10",
  },
  {
    text: "The Lord is my shepherd; I shall not want.",
    source: "Psalm 23:1",
  },
  {
    text: "In everything by prayer and supplication with thanksgiving let your requests be made known to God.",
    source: "Philippians 4:6",
  },
  {
    text: "Call to me and I will answer you, and will tell you great and hidden things.",
    source: "Jeremiah 33:3",
  },
  {
    text: "Draw near to God, and he will draw near to you.",
    source: "James 4:8",
  },
  {
    text: "Rejoice always, pray without ceasing, give thanks in all circumstances.",
    source: "1 Thessalonians 5:16-18",
  },
  {
    text: "The effectual fervent prayer of a righteous man availeth much.",
    source: "James 5:16",
  },
];

function getDailyIndex(): number {
  const day = new Date().getDate();
  return day % INSPIRATIONS.length;
}

interface Props {
  colors: ThemeColors;
}

export function DailyInspirationCard({ colors }: Props) {
  const [index, setIndex] = useState(getDailyIndex());
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const refresh = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setIndex((prev) => (prev + 1) % INSPIRATIONS.length);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
  };

  const inspiration = INSPIRATIONS[index];

  const styles = makeStyles(colors);

  return (
    <View style={styles.card}>
      <Measured>{(w) => <StillWatersScene width={w} height={Math.round(w * 0.36)} />}</Measured>
      <View style={styles.body}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Today&apos;s word</Text>
          <TouchableOpacity onPress={refresh} style={styles.refreshButton} accessibilityLabel="Another verse" hitSlop={8}>
            <Ionicons name="refresh" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <Animated.View style={{ opacity: fadeAnim }}>
          <Text style={styles.quoteText}>{inspiration.text}</Text>
          <Text style={styles.sourceText}>{inspiration.source}</Text>
        </Animated.View>
      </View>
    </View>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: Radius.xxl,
      marginHorizontal: Spacing.lg,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
      elevation: 3,
      overflow: 'hidden',
    },
    body: {
      padding: Spacing.lg,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.sm,
    },
    cardTitle: {
      fontSize: FontSize.sm,
      fontWeight: FontWeight.semibold,
      color: colors.accent,
    },
    refreshButton: {
      width: 30,
      height: 30,
      borderRadius: Radius.full,
      backgroundColor: colors.backgroundSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    quoteText: {
      fontSize: FontSize.xl,
      color: colors.text,
      lineHeight: 28,
      marginBottom: Spacing.sm,
      fontWeight: FontWeight.medium,
    },
    sourceText: {
      fontSize: FontSize.sm,
      color: colors.textSecondary,
      fontWeight: FontWeight.medium,
    },
  });
}
