import { useState } from 'react';
import { ViewStyle } from 'react-native';
import { useStore } from '@/data/store';
import type { Faida } from '@/data/types';
import { TextButton } from './Buttons';
import { Dialog } from './Dialog';

/** Deletes one of the reader's notes, after asking: it cannot be brought back. */
export function DeleteNote({ note, color, style }: { note: Faida; color?: string; style?: ViewStyle }) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <TextButton size={14} color={color} onPress={() => setAsking(true)} style={style}>حذف</TextButton>
      <Dialog visible={asking} title="تحذف الفائدة؟" body={`${note.photoUri ? 'تنحذف هي وصورة صفحتها' : 'تنحذف'} وما نقدر نرجّعها.${note.visibility === 'circle' ? ' وتنحذف بعد من الحلقة مع الردود اللي تحتها.' : ''}`}
        confirm="احذفها" cancel="لا، خلّها" onCancel={() => setAsking(false)} onConfirm={() => useStore.getState().removeFaida(note.id)} />
    </>
  );
}
