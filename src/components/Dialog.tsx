import { ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { radius, useTheme } from '@/theme';
import { PrimaryButton, SecondaryButton } from './Buttons';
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

/** A bottom sheet with one question and two answers. */
export function Dialog({ visible, title, body, confirm, cancel, onConfirm, onCancel }: Props) {
  const t = useTheme();
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <Pressable onPress={onCancel} style={{ flex: 1, backgroundColor: 'rgba(5,7,15,0.6)', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: t.s1, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, gap: 14 }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: t.ln2 }} />
          <Txt size={20} weight={700}>{title}</Txt>
          {typeof body === 'string' ? <Txt size={14} color={t.tx2}>{body}</Txt> : body}
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
            <SecondaryButton label={cancel} onPress={onCancel} style={{ flex: 1 }} />
            <PrimaryButton label={confirm} onPress={onConfirm} style={{ flex: 1.4 }} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function Toast({ text }: { text: string }) {
  const t = useTheme();
  if (!text) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', bottom: 110, left: 22, right: 22, alignItems: 'center' }}>
      <View style={{ backgroundColor: t.inv, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 10 }}>
        <Txt size={14} weight={700} color={t.invt} center>{text}</Txt>
      </View>
    </View>
  );
}
