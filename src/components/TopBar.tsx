import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { radius, useTheme } from '@/theme';
import { IconBack, IconClose } from './Icons';
import { PRESS_SCALE } from './Motion';
import { H1, Meta } from './Txt';

/** A square control holding one icon. */
export function IconButton({ label, onPress, children, fill, disabled }: {
  label: string; onPress: () => void; children: ReactNode; fill?: string; disabled?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} hitSlop={6} onPress={onPress}
      style={({ pressed }) => ({
        width: 46, height: 46, borderRadius: radius.control, backgroundColor: fill ?? t.s2,
        alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1, transform: [{ scale: pressed ? PRESS_SCALE : 1 }],
      })}>
      {children}
    </Pressable>
  );
}

/** Back (or close), then the screen's title, or `from`: a quiet note of where you are. */
export function TopBar({ title, from, close, onBack }: { title?: string; from?: string; close?: boolean; onBack?: () => void }) {
  const t = useTheme();
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <IconButton label={close ? 'إغلاق' : 'رجوع'} onPress={back}>
        {close ? <IconClose color={t.tx} size={20} /> : <IconBack color={t.tx} size={20} />}
      </IconButton>
      {title ? <H1 size={26} style={{ flex: 1 }}>{title}</H1> : from ? <Meta style={{ flex: 1 }}>{from}</Meta> : null}
    </View>
  );
}
