import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme';
import { IconBack, IconClose } from './Icons';
import { PRESS_SCALE } from './Motion';
import { Txt } from './Txt';

/** Back (or close) on the start side, an optional title, and an optional action on the end side. */
export function TopBar({ title, close, right, onBack }: { title?: string; close?: boolean; right?: ReactNode; onBack?: () => void }) {
  const t = useTheme();
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={close ? 'إغلاق' : 'رجوع'} hitSlop={10} onPress={back}
        style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: t.s2, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? PRESS_SCALE : 1 }] })}>
        {close ? <IconClose color={t.tx} size={20} /> : <IconBack color={t.tx} size={20} />}
      </Pressable>
      {title ? <Txt size={16} weight={700} center style={{ flex: 1 }}>{title}</Txt> : <View style={{ flex: 1 }} />}
      <View style={{ minWidth: 44, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}
