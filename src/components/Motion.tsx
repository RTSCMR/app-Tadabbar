import { ReactNode, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, ViewStyle } from 'react-native';
import { ease } from '@/theme';

const out = Easing.bezier(...ease.out);

/** True when the person asked the system for less motion. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

/**
 * Fades its children in while lifting them a few points, as the design's
 * `rise` motion does. `lead` is the larger first element of a screen;
 * `delay` staggers the ones after it. With reduced motion it only fades.
 */
export function Rise({ children, delay = 0, lead, style }: { children: ReactNode; delay?: number; lead?: boolean; style?: ViewStyle }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: reduced ? 200 : lead ? 380 : 300, delay, easing: out, useNativeDriver: true }).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const lift = reduced ? 0 : lead ? 14 : 8;
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [lift, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** The scale every pressable shrinks to while held. */
export const PRESS_SCALE = 0.97;
