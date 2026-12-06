import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme';
import { IconBack, IconClose } from './Icons';
import { Txt } from './Txt';

/** Back (or close) on the start side, an optional title, and an optional action on the end side. */
export function TopBar({ title, close, right, onBack }: { title?: string; close?: boolean; right?: ReactNode; onBack?: () => void }) {
  const t = useTheme();
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={close ? 'إغلاق' : 'رجوع'} hitSlop={10} onPress={back}
        style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.s1, borderWidth: 1, borderColor: t.ln, alignItems: 'center', justifyContent: 'center' }}>
        {close ? <IconClose color={t.tx} size={18} /> : <IconBack color={t.tx} size={18} />}
      </Pressable>
      {title ? <Txt size={16} weight={700} center style={{ flex: 1 }}>{title}</Txt> : <View style={{ flex: 1 }} />}
      <View style={{ minWidth: 40, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}
