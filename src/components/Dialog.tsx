import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, View } from 'react-native';
import { ease, radius, useTheme } from '@/theme';
import { PrimaryButton, SecondaryButton } from './Buttons';
import { useReducedMotion } from './Motion';
import { Txt } from './Txt';

interface Props {
  visible: boolean;
  title: string;
  body?: ReactNode;
  confirm: string;
  cancel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const drawer = Easing.bezier(...ease.drawer);
const out = Easing.bezier(...ease.out);

/**
 * A bottom sheet with one question and two answers. The sheet slides up on
 * the drawer curve (380ms) while the scrim fades, and leaves faster (200ms).
 */
export function Dialog({ visible, title, body, confirm, cancel, onConfirm, onCancel }: Props) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const [h, setH] = useState(400);
  const p = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(p, { toValue: 1, duration: reduced ? 200 : 380, easing: drawer, useNativeDriver: true }).start();
    } else if (mounted) {
      Animated.timing(p, { toValue: 0, duration: 200, easing: out, useNativeDriver: true }).start(({ finished }) => finished && setMounted(false));
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const translateY = reduced ? 0 : p.interpolate({ inputRange: [0, 1], outputRange: [h, 0] });
  return (
    <Modal transparent visible={mounted} animationType="none" onRequestClose={onCancel}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents={visible ? 'auto' : 'none'}>
        <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, opacity: p }}>
          <Pressable accessibilityLabel="إغلاق" onPress={onCancel} style={{ flex: 1, backgroundColor: 'rgba(5,7,15,0.6)' }} />
        </Animated.View>
        <Animated.View
          onLayout={(e) => setH(e.nativeEvent.layout.height)}
          style={{
            backgroundColor: t.s1, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, gap: 14,
            boxShadow: `inset 0 1px 0 ${t.hl}`, opacity: reduced ? p : 1, transform: [{ translateY }],
          }}
        >
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: t.ln2 }} />
          <Txt size={20} weight={700} lh={1.35}>{title}</Txt>
          {typeof body === 'string' ? <Txt size={14} color={t.tx2} lh={1.7}>{body}</Txt> : body}
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
            <SecondaryButton label={cancel} onPress={onCancel} style={{ flex: 1 }} />
            <PrimaryButton label={confirm} onPress={onConfirm} style={{ flex: 1.4 }} />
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
        position: 'absolute', top: 60, left: 22, right: 22, zIndex: 9,
        opacity: v,
        transform: reduced ? [] : [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) },
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] }) },
        ],
      }}
    >
      <View style={{ backgroundColor: t.inv, borderRadius: radius.small, paddingHorizontal: 16, paddingVertical: 13, boxShadow: `0 12px 28px -10px ${t.sh}` }}>
        <Txt size={14} weight={700} color={t.invt} center>{shown}</Txt>
      </View>
    </Animated.View>
  );
}
