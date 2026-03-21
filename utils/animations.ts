import { useRef, useEffect } from 'react';
import { Animated, Easing } from 'react-native';

export const Duration = {
  fast:   200,
  normal: 350,
  slow:   500,
  gentle: 700,
} as const;

export const Ease = {
  out:   Easing.out(Easing.cubic),
  inOut: Easing.inOut(Easing.cubic),
} as const;

export function fadeSlideUp(
  value: Animated.Value,
  options?: { duration?: number; delay?: number }
): Animated.CompositeAnimation {
  const { duration = Duration.normal, delay = 0 } = options ?? {};
  return Animated.timing(value, {
    toValue:         1,
    duration,
    delay,
    easing:          Ease.out,
    useNativeDriver: true,
  });
}

export function fadeIn(
  value: Animated.Value,
  options?: { duration?: number; delay?: number }
): Animated.CompositeAnimation {
  const { duration = Duration.normal, delay = 0 } = options ?? {};
  return Animated.timing(value, {
    toValue:         1,
    duration,
    delay,
    easing:          Ease.out,
    useNativeDriver: true,
  });
}

export function scaleIn(value: Animated.Value): Animated.CompositeAnimation {
  value.setValue(0.92);
  return Animated.spring(value, {
    toValue:         1,
    useNativeDriver: true,
    tension:         100,
    friction:        8,
  });
}

export function pulse(value: Animated.Value): Animated.CompositeAnimation {
  return Animated.loop(
    Animated.sequence([
      Animated.timing(value, {
        toValue:         1.03,
        duration:        900,
        easing:          Easing.inOut(Easing.sin), // was Easing.sine — doesn't exist
        useNativeDriver: true,
      }),
      Animated.timing(value, {
        toValue:         1,
        duration:        900,
        easing:          Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    ])
  );
}

export function useEntranceAnimation(
  count: number,
  options?: { stagger?: number; duration?: number }
): Animated.Value[] {
  const { stagger = 80, duration = Duration.normal } = options ?? {};
  const values = useRef(
    Array.from({ length: count }, () => new Animated.Value(0))
  ).current;

  useEffect(() => {
    Animated.stagger(stagger, values.map((v) => fadeSlideUp(v, { duration }))).start();
  }, []);

  return values;
}

export function entranceStyle(
  value: Animated.Value,
  translateY: [number, number] = [20, 0]
) {
  return {
    opacity:   value,
    transform: [
      {
        translateY: value.interpolate({
          inputRange:  [0, 1],
          outputRange: translateY,
        }),
      },
    ],
  };
}