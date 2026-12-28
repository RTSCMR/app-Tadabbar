import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, View } from 'react-native';
import { ease, radius, useTheme } from '@/theme';
import { PrimaryButton, TextButton } from './Buttons';
import { useReducedMotion } from './Motion';
import { H1, Txt } from './Txt';

interface Props {
  visible: boolean;
  title: string;
  body?: ReactNode;
  /** Leave out when the answers are in the body. */
  confirm?: string;
  cancel: string;
  onConfirm?: () => void;
  onCancel: () => void;
}

const drawer = Easing.bezier(...ease.drawer);
const out = Easing.bezier(...ease.out);

/**
 * A bottom sheet with one question and two answers. The sheet slides up on
 * the drawer curve (340ms) while the scrim fades, and leaves faster (200ms).
 */
export function Dialog({ visible, title, body, confirm, cancel, onConfirm, onCancel }: Props) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const [h, setH] = useState(400);
  const p = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- stays mounted until the closing motion ends
      setMounted(true);
      Animated.timing(p, { toValue: 1, duration: reduced ? 200 : 340, easing: drawer, useNativeDriver: true }).start();
    } else if (mounted) {
      Animated.timing(p, { toValue: 0, duration: 200, easing: out, useNativeDriver: true }).start(({ finished }) => finished && setMounted(false));
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const translateY = reduced ? 0 : p.interpolate({ inputRange: [0, 1], outputRange: [h, 0] });
  return (
    <Modal transparent visible={mounted} animationType="none" onRequestClose={onCancel}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents={visible ? 'auto' : 'none'}>
        <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, opacity: p }}>
          <Pressable accessibilityLabel="إغلاق" onPress={onCancel} style={{ flex: 1, backgroundColor: 'rgba(4,7,20,0.66)' }} />
        </Animated.View>
        <Animated.View
          onLayout={(e) => setH(e.nativeEvent.layout.height)}
          style={{
            backgroundColor: t.s1, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 34, gap: 14,
            opacity: reduced ? p : 1, transform: [{ translateY }],
          }}
        >
          <View style={{ alignSelf: 'center', width: 44, height: 6, borderRadius: 3, backgroundColor: t.ln2, marginBottom: 6 }} />
          <H1 size={25}>{title}</H1>
          {typeof body === 'string' ? <Txt size={16} color={t.tx2} lh={1.75}>{body}</Txt> : body}
          <View style={{ gap: 6 }}>
            {confirm && onConfirm ? <PrimaryButton label={confirm} onPress={onConfirm} /> : null}
            <TextButton onPress={onCancel} color={t.tx}>{cancel}</TextButton>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** A short note that drops in at the top and fades away. */
export function Toast({ text }: { text: string }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(text);

  useEffect(() => {
    if (text) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the old text stays up while it fades out
      setShown(text);
      v.setValue(0);
      Animated.timing(v, { toValue: 1, duration: 400, easing: out, useNativeDriver: true }).start();
    } else {
      Animated.timing(v, { toValue: 0, duration: 400, useNativeDriver: true }).start(({ finished }) => finished && setShown(''));
    }
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!shown) return null;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      role="status"
      style={{
        position: 'absolute', top: 60, left: 20, right: 20, zIndex: 9,
        opacity: v,
        transform: reduced ? [] : [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) },
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] }) },
        ],
      }}
    >
      <View style={{ backgroundColor: t.inv, borderRadius: radius.control, paddingHorizontal: 16, paddingVertical: 13 }}>
        <Txt size={14} weight={700} color={t.invt} center>{shown}</Txt>
      </View>
    </Animated.View>
  );
}
