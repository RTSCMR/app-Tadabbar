import { useState } from 'react';
import { View } from 'react-native';
import { Field, H1, H3, Meta, PrimaryButton, Screen, Segmented, Steps, Txt } from '@/components';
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
  // Signing in with Apple may have brought the name already.
  const [name, setName] = useState(() => useStore.getState().profile.name);

  const start = () => {
    setProfile({ name: name.trim() || 'قارئ' });
    complete(books, days, mins, extra);
    reset();
  };

  return (
    <Screen edges={['top', 'bottom']} gap={28} footer={<PrimaryButton label="ابدأ أول جلسة" onPress={start} />}>
      <Steps count={2} at={1} />
      <View>
        <H1>كم تقدر تقرأ بالأسبوع؟</H1>
        <Meta size={15}>خلّه شي تقدر عليه حتى في الأسبوع الزحمة.</Meta>
      </View>
      <View style={{ gap: 12 }}>
        <H3>أيام بالأسبوع</H3>
        <Segmented big label="أيام بالأسبوع" options={DAYS.map((d) => [d, String(d)])} value={days} onChange={setDays} />
      </View>
      <View style={{ gap: 12 }}>
        <H3>دقائق بالجلسة</H3>
        <Segmented big label="دقائق بالجلسة" options={MINS.map((m) => [m, String(m)])} value={mins} onChange={setMins} />
      </View>
      <Field label="وش نناديك؟" placeholder="اسمك" value={name} onChangeText={setName} maxLength={24} />
      <Txt size={16} lh={1.75} color={t.tx2}>أي كتاب تقرأ منه في اليوم يحسب في سلسلتك. الباقي نعلّمك عليه وقت ما تحتاجه.</Txt>
    </Screen>
  );
}
