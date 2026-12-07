import { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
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
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>Daily Inspiration</Text>
        <TouchableOpacity onPress={refresh} style={styles.refreshButton}>
          <Text style={styles.refreshIcon}>↻</Text>
        </TouchableOpacity>
      </View>

      <Animated.View style={{ opacity: fadeAnim }}>
        <Text style={styles.quoteText}>&ldquo;{inspiration.text}&rdquo;</Text>
        <Text style={styles.sourceText}>{inspiration.source}</Text>
      </Animated.View>

      <View style={styles.accent} />
    </View>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: Radius.xl,
      padding: Spacing.lg,
      marginHorizontal: Spacing.lg,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 1,
      shadowRadius: 12,
      elevation: 4,
      borderWidth: 1,
      borderColor: colors.borderLight,
      overflow: 'hidden',
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.md,
    },
    cardTitle: {
      fontSize: FontSize.xs,
      fontWeight: FontWeight.semibold,
      color: colors.primary,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
    },
    refreshButton: {
      width: 28,
      height: 28,
      borderRadius: Radius.full,
      backgroundColor: colors.backgroundSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    refreshIcon: {
      fontSize: 16,
      color: colors.textSecondary,
    },
    quoteText: {
      fontSize: FontSize.lg,
      color: colors.text,
      lineHeight: 26,
      fontStyle: 'italic',
      marginBottom: Spacing.sm,
      fontWeight: FontWeight.regular,
    },
    sourceText: {
      fontSize: FontSize.sm,
      color: colors.primary,
      fontWeight: FontWeight.medium,
    },
    accent: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      width: 4,
      //height: '100%',
      backgroundColor: colors.primary,
      borderTopLeftRadius: Radius.xl,
      borderBottomLeftRadius: Radius.xl,
    },
  });
}