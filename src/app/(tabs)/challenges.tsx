import { Share, View } from 'react-native';
import { BookCover, Card, PrimaryButton, Screen, Txt } from '@/components';
import { CATALOG } from '@/data/catalog';
import { inviteMessage } from '@/data/invite';
import { useStore } from '@/data/store';
import { useTheme } from '@/theme';

/**
 * Circles (حلقة) and faida exchanges (تبادل) need accounts and a server.
 * Until the Supabase backend lands, this tab shows how they work and lets the reader invite friends.
 */
export default function Challenges() {
  const t = useTheme();
  const currentId = useStore((s) => s.currentBookId);
  const book = useStore((s) => (currentId ? s.books[currentId] : undefined));
  const invite = () => Share.share({ message: inviteMessage(book?.title) }).catch(() => {});
  const atomic = CATALOG[0];

  return (
    <Screen style={{ paddingBottom: 120 }} gap={22}>
      <View style={{ gap: 4 }}>
        <Txt size={30} weight={700} lh={1.35}>التحديات</Txt>
        <Txt size={14} color={t.mu}>الحلقة على نفس الكتاب، والتبادل بين شخصين كل واحد بكتابه.</Txt>
      </View>

      <Card dashed style={{ gap: 8, paddingVertical: 22 }}>
        <Txt size={18} weight={700}>التحديات أحلى مع ربعك</Txt>
        <Txt size={14} color={t.mu}>ما عندك أصدقاء هنا للحين. ادعُ أحد يقرأ معك، أو جرّب حلقة عامة مع قرّاء جدد.</Txt>
        <PrimaryButton label="ادعُ صديق" onPress={invite} style={{ marginTop: 6 }} />
      </Card>

      <View style={{ gap: 12 }}>
        <Txt size={20} weight={700} lh={1.35}>حلقات عامة</Txt>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <BookCover book={atomic} width={48} height={72} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size={16} weight={700}>{atomic.title}</Txt>
            <Txt size={13} color={t.mu}>حلقة عامة · قريبًا</Txt>
            <Txt size={13} color={t.dim}>محطة نقاش كل ثلث من الكتاب</Txt>
          </View>
        </Card>
      </View>

      <View style={{ gap: 12 }}>
        <Txt size={20} weight={700} lh={1.35}>كيف تشتغل</Txt>
        <Card style={{ gap: 10 }}>
          <Rule dot={t.am} title="الحلقة" body="5 قرّاء على نفس الكتاب. الصفحة بنقطة، والفائدة أو الرد في النقاش بـ5 نقاط. الصفحات فوق الحد المعقول ما تنحسب." />
          <Rule dot={t.am} title="محطات النقاش" body="النقاش مقفل لين توصل صفحة المحطة، عشان ما أحد يحرق على أحد." />
          <Rule dot={t.blt} title="تبادل الفوائد" body="جولة كل 3 أيام. فائدة صاحبك تنكشف أول ما ترسل فائدتك، وكل واحد يقيّم الثاني. الأنفع يكسب، مو الأسرع." />
        </Card>
      </View>
    </Screen>
  );
}

function Rule({ dot, title, body }: { dot: string; title: string; body: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot, marginTop: 9 }} />
      <View style={{ flex: 1 }}>
        <Txt size={14} weight={800}>{title}</Txt>
        <Txt size={13} color={t.tx2}>{body}</Txt>
      </View>
    </View>
  );
}
