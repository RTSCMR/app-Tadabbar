import { useState } from 'react';
import { View } from 'react-native';
import { Card, Chip, Field, PrimaryButton, Screen, Steps, Txt } from '@/components';
import { useOnboarding } from '@/data/onboarding';
import { useStore } from '@/data/store';
import { useTheme } from '@/theme';

const DAYS = [2, 3, 4, 5, 7];
const MINS = [10, 20, 30, 45];

export default function Pace() {
  const t = useTheme();
  const { books, extra, reset } = useOnboarding();
  const complete = useStore((s) => s.completeOnboarding);
  const setProfile = useStore((s) => s.setProfile);
  const [days, setDays] = useState(4);
  const [mins, setMins] = useState(20);
  const [name, setName] = useState('');

  const start = () => {
    setProfile({ name: name.trim() || 'قارئ' });
    complete(books, days, mins, extra);
    reset();
  };

  return (
    <Screen edges={['top', 'bottom']} footer={<PrimaryButton label="ابدأ أول جلسة" onPress={start} />}>
      <Steps count={2} at={1} />
      <View style={{ gap: 6 }}>
        <Txt size={30} weight={700} lh={1.35}>كم تقدر تقرأ بالأسبوع؟</Txt>
        <Txt size={15} color={t.mu}>خلّه شي تقدر عليه حتى في الأسبوع الزحمة.</Txt>
      </View>
      <View style={{ gap: 10 }}>
        <Txt size={14} weight={700} color={t.mu}>أيام بالأسبوع</Txt>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {DAYS.map((d) => <Chip key={d} label={String(d)} selected={d === days} onPress={() => setDays(d)} />)}
        </View>
      </View>
      <View style={{ gap: 10 }}>
        <Txt size={14} weight={700} color={t.mu}>دقائق بالجلسة</Txt>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {MINS.map((m) => <Chip key={m} label={String(m)} selected={m === mins} onPress={() => setMins(m)} />)}
        </View>
      </View>
      <Field label="وش نناديك؟" placeholder="اسمك" value={name} onChangeText={setName} maxLength={24} />
      <Card tint style={{ gap: 6 }}>
        <Txt size={14} weight={800}>كيف تنحسب سلسلتك</Txt>
        <Txt size={13} color={t.tx2}>أي كتاب تقرأ منه في اليوم يحسب. الباقي نعلّمك عليه وقت ما تحتاجه.</Txt>
      </Card>
    </Screen>
  );
}
