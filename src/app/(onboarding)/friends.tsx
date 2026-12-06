import { router } from 'expo-router';
import { Share, View } from 'react-native';
import { Avatar, Card, PrimaryButton, Screen, Steps, TextButton, Txt } from '@/components';
import { CATALOG } from '@/data/catalog';
import { useOnboarding } from '@/data/onboarding';
import { inviteMessage } from '@/data/invite';
import { useTheme } from '@/theme';

export default function ReadWithFriends() {
  const t = useTheme();
  const { books } = useOnboarding();
  const first = CATALOG.find((b) => b.id === books[0]);

  const invite = () => Share.share({ message: inviteMessage(first?.title) }).catch(() => {});

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={
        <View style={{ gap: 6 }}>
          <PrimaryButton label="أرسل الرابط على واتساب" onPress={invite} />
          <TextButton onPress={() => router.push('/pace')} style={{ alignSelf: 'center' }}>
            <Txt size={15} weight={600} color={t.mu}>بعدين</Txt>
          </TextButton>
        </View>
      }
    >
      <Steps count={3} at={1} />
      <View style={{ gap: 6 }}>
        <Txt size={30} weight={700} lh={1.25}>اقرأ مع ربعك</Txt>
        <Txt size={15} color={t.mu}>اللي يقرأ مع أحد يكمل أكثر. أرسل الرابط لربعك وتقرون نفس الكتاب في حلقة وحدة.</Txt>
      </View>
      <Card style={{ alignItems: 'center', gap: 16, paddingVertical: 26 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Avatar letter="ر" size={48} ring />
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.ln2, alignItems: 'center', justifyContent: 'center' }}>
              <Txt size={20} color={t.mu} center lh={1.2}>+</Txt>
            </View>
          ))}
        </View>
        <View style={{ alignItems: 'center' }}>
          <Txt size={17} weight={700} center>حلقة {first?.title ?? 'كتابك'}</Txt>
          <Txt size={13} color={t.mu} center>أنت، ومكان لـ4 من ربعك</Txt>
        </View>
      </Card>
    </Screen>
  );
}
