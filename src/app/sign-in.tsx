import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Field, LinkButton, Meta, PrimaryButton, Screen, TextButton, TopBar, Txt } from '@/components';
import { sendCode, SignInError, verifyCode } from '@/data/account';
import { digitsOnly } from '@/domain/arabic';
import { useTheme } from '@/theme';

const PROBLEM: Record<SignInError, string> = {
  badEmail: 'تأكد من الإيميل، فيه شي ناقص.',
  badCode: 'الرمز غلط أو انتهى وقته. تأكد منه أو اطلب رمز جديد.',
  tooMany: 'طلبت رموز كثيرة. انتظر شوي وجرّب مرة ثانية.',
  notOpen: 'التسجيل مفتوح لفريق التجربة بس الحين.',
  otherAccount: 'هالجوال عليه قراءة حساب ثاني. ادخل بنفس الإيميل الأول، أو امسح بيانات الجوال من «أنا» وابدأ من جديد.',
  offline: 'ما فيه اتصال بالإنترنت. جرّب مرة ثانية.',
  failed: 'ما ضبطت هالمرة. جرّب بعد شوي.',
};

/** Seconds before another code can be asked for. The server refuses one sooner. */
const WAIT = 60;

export default function SignIn() {
  const t = useTheme();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [problem, setProblem] = useState<SignInError | null>(null);
  const address = email.trim().toLowerCase();

  useEffect(() => {
    if (!wait) return;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const run = async (step: () => Promise<SignInError | null>, done: () => void) => {
    setBusy(true);
    setProblem(null);
    const e = await step().catch((): SignInError => 'failed');
    setBusy(false);
    if (e) setProblem(e); else done();
  };
  const send = () => run(() => sendCode(address), () => { setSent(true); setCode(''); setWait(WAIT); });
  const verify = () => run(() => verifyCode(address, code), () => (router.canGoBack() ? router.back() : router.replace('/me')));

  const note = problem ? <Txt size={15} color={t.danger} accessibilityRole="alert">{PROBLEM[problem]}</Txt> : null;

  if (sent) {
    return (
      <Screen edges={['top', 'bottom']} footer={<PrimaryButton label={busy ? 'لحظة…' : 'ادخل'} disabled={busy || code.length < 6} onPress={verify} />}>
        <TopBar title="اكتب الرمز" onBack={() => { setSent(false); setProblem(null); }} />
        <Meta size={15}>أرسلنا رمز على {address}. لو ما وصلك شف البريد غير المرغوب.</Meta>
        <Field label="الرمز" value={code} onChangeText={(v) => setCode(digitsOnly(v, 10))} keyboardType="number-pad" autoFocus
          textContentType="oneTimeCode" autoComplete="one-time-code" onSubmitEditing={() => { if (!busy && code.length >= 6) void verify(); }} />
        {note}
        {wait ? <Meta>تقدر تطلب رمز جديد بعد {wait} ثانية</Meta> : <LinkButton label="أرسل رمز جديد" onPress={() => { if (!busy) void send(); }} />}
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}
      footer={
        <View style={{ gap: 6 }}>
          <PrimaryButton label={busy ? 'لحظة…' : 'أرسل الرمز'} disabled={busy || !/^\S+@\S+\.\S+$/.test(address)} onPress={send} />
          <TextButton color={t.tx} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>مو الحين</TextButton>
        </View>
      }>
      <TopBar title="حسابك" close />
      <Txt size={16} lh={1.75} color={t.tx2}>نرسل لك رمز على إيميلك وتدخل فيه، بدون كلمة سر. ولو ما عندك حساب ينفتح لك واحد.</Txt>
      <Field label="الإيميل" value={email} onChangeText={setEmail} placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none"
        autoCorrect={false} autoComplete="email" textContentType="emailAddress" autoFocus maxLength={254} />
      {note}
      <Meta>كتبك وجلساتك وفوائدك تنحفظ في حسابك وتلقاها لو غيّرت جوالك. صور الصفحات تبقى على جوالك بس.</Meta>
    </Screen>
  );
}
