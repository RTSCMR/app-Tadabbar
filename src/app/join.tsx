import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BookPanel, Field, H1, Meta, PrimaryButton, Screen, SecondaryButton, TopBar, Txt } from '@/components';
import { JoinError, joinWithBook, useAccount } from '@/data/account';
import { fetchInvite, useCirclesStore } from '@/data/circles';
import { useStore } from '@/data/store';
import { online } from '@/data/supabase';
import { Circle, cleanInviteCode, endsLabel, readersLabel } from '@/domain/circles';
import { dayKey } from '@/domain/dates';
import { fonts } from '@/theme';

/** Opened by an invite link (tadabbar://join?code=…), or empty from «عندي رمز دعوة». */
export default function Join() {
  const { code: given } = useLocalSearchParams<{ code?: string }>();
  if (!online) return <Redirect href="/" />;
  const code = cleanInviteCode(given ?? '');
  return code ? <Invitation key={code} code={code} /> : <TypeCode wrong={!!given} />;
}

function TypeCode({ wrong }: { wrong: boolean }) {
  const [text, setText] = useState('');
  const code = cleanInviteCode(text);
  const open = () => { if (code) router.setParams({ code }); };
  return (
    <Screen edges={['top', 'bottom']} footer={<PrimaryButton label="افتح الدعوة" disabled={!code} onPress={open} />}>
      <TopBar />
      <View>
        <H1>اكتب رمز الدعوة</H1>
        <Meta size={15}>{wrong ? 'الرابط ناقص. اكتب الرمز اللي في رسالة صديقك.' : '8 حروف وأرقام، تلقاها في رسالة صديقك.'}</Meta>
      </View>
      <Field accessibilityLabel="رمز الدعوة" value={text} onChangeText={setText} autoFocus autoCapitalize="characters" autoCorrect={false}
        maxLength={12} returnKeyType="go" onSubmitEditing={open}
        style={{ height: 72, textAlign: 'center', writingDirection: 'ltr', fontFamily: fonts.head[700], fontSize: 26, letterSpacing: 4 }} />
    </Screen>
  );
}

const PROBLEM: Record<JoinError, string> = {
  full: 'الحلقة اكتملت. قل لصديقك يسوي حلقة ثانية.',
  closed: 'هالحلقة ما عادت مفتوحة.',
  failed: 'ما ضبطت هالمرة. تأكد من النت وجرّب مرة ثانية.',
};

function Invitation({ code }: { code: string }) {
  const user = useAccount((s) => s.user);
  const onboarded = useStore((s) => s.profile.onboarded);
  const setPendingInvite = useStore((s) => s.setPendingInvite);
  const [found, setFound] = useState<Circle | 'missing' | 'failed' | null>(null);
  const [tries, setTries] = useState(0);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<JoinError | null>(null);
  const inList = useCirclesStore((s) => !!s.circles?.some((c) => c.invite_code === code && c.joined));

  useEffect(() => {
    let open = true;
    void fetchInvite(code).then((c) => { if (open) setFound(c); });
    return () => { open = false; };
    // Again after signing in: the reader may already be a member.
  }, [code, tries, user?.id]);

  if (!found || typeof found === 'string') {
    return (
      <Screen edges={['top', 'bottom']}>
        <TopBar from="دعوة" />
        <Meta size={15}>
          {!found ? 'نجيب الدعوة…' : found === 'missing' ? 'الدعوة هذي غلط أو الحلقة انتهت. تأكد من الرابط مع صديقك.' : 'ما قدرنا نجيب الدعوة. تأكد من النت.'}
        </Meta>
        {found === 'failed' ? <SecondaryButton label="جرّب مرة ثانية" onPress={() => { setFound(null); setTries(tries + 1); }} /> : null}
      </Screen>
    );
  }

  const c = found;
  const joined = inList || c.joined;
  const enter = () => {
    setPendingInvite(null);
    router.replace({ pathname: '/circles/[id]', params: { id: c.id } });
  };
  const join = async () => {
    if (!onboarded) { setPendingInvite(code); router.replace('/'); return; }
    if (joined) { enter(); return; }
    if (!user) { router.push({ pathname: '/sign-in', params: { invite: code } }); return; }
    setBusy(true);
    setProblem(null);
    const e = await joinWithBook(c);
    setBusy(false);
    if (e) setProblem(e); else enter();
  };

  return (
    <Screen edges={['top', 'bottom']} gap={18}>
      <TopBar from="دعوة لحلقة خاصة" />
      <H1 size={27}>{c.owner_name || 'صديقك'} يدعوك تقرون سوا</H1>
      <BookPanel book={c}>
        <Txt accessibilityRole="header" head size={36} weight={800} lh={1.45} color={c.ink}>{c.title}</Txt>
        {c.author ? <Txt size={16} color={c.ink}>{c.author}</Txt> : null}
        <Txt head size={17} weight={700} color={c.ink} style={{ marginTop: 34 }}>{readersLabel(c.readers)}</Txt>
        <Txt size={15} lh={1.7} color={c.ink}>{c.pages} صفحة · {endsLabel(c.ends_on, dayKey())}</Txt>
      </BookPanel>
      <View style={{ gap: 6 }}>
        <PrimaryButton label={busy ? 'لحظة…' : !onboarded ? 'ابدأ مع تدبّر' : joined ? 'افتح الحلقة' : 'انضم للحلقة'} disabled={busy} onPress={() => void join()} />
        <Meta center>
          {!onboarded ? 'خطوتين سريعة، وتلقى الدعوة تنتظرك في «اليوم».' : joined ? 'أنت في هالحلقة.' : `${user ? '' : 'تحتاج حساب عشان تنضم. '}أعضاء الحلقة يشوفون اسمك وصفحتك في هالكتاب.`}
        </Meta>
        {problem ? <Meta center>{PROBLEM[problem]}</Meta> : null}
      </View>
    </Screen>
  );
}
