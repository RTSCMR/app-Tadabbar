import { ReactNode, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { sendCode, SignInError, verifyCode } from '@/data/account';
import { digitsOnly } from '@/domain/arabic';
import { useTheme } from '@/theme';
import { LinkButton, PrimaryButton, TextButton } from './Buttons';
import { Field } from './Field';
import { Screen } from './Screen';
import { TopBar } from './TopBar';
import { Meta, Txt } from './Txt';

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

const aboveKeyboard = (screen: ReactNode) => (
  <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>{screen}</KeyboardAvoidingView>
);

/** Email, then the code sent to it. The same steps open a new account and an old one. */
export function SignIn({ title, skip, onSkip, onDone }: { title: string; skip: string; onSkip: () => void; onDone: () => void }) {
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
  const verify = () => run(() => verifyCode(address, code), onDone);

  const validEmail = /^\S+@\S+\.\S+$/.test(address);
  const note = problem ? <Txt size={15} color={t.danger} accessibilityRole="alert">{PROBLEM[problem]}</Txt> : null;

  if (sent) {
    return aboveKeyboard(
      <Screen edges={['top', 'bottom']} footer={<PrimaryButton label={busy ? 'لحظة…' : 'ادخل'} disabled={busy || code.length < 6} onPress={verify} />}>
        <TopBar title="اكتب الرمز" onBack={() => { setSent(false); setProblem(null); }} />
        <Meta size={15}>أرسلنا رمز على {address}. لو ما وصلك شف البريد غير المرغوب.</Meta>
        <Field label="الرمز" value={code} onChangeText={(v) => setCode(digitsOnly(v, 10))} keyboardType="number-pad" autoFocus
          textContentType="oneTimeCode" autoComplete="one-time-code" onSubmitEditing={() => { if (!busy && code.length >= 6) void verify(); }} />
        {note}
        {wait ? <Meta>تقدر تطلب رمز جديد بعد {wait} ثانية</Meta> : <LinkButton label="أرسل رمز جديد" onPress={() => { if (!busy) void send(); }} />}
      </Screen>,
    );
  }

  return aboveKeyboard(
    <Screen edges={['top', 'bottom']}
      footer={
        <View style={{ gap: 6 }}>
          <PrimaryButton label={busy ? 'لحظة…' : 'أرسل الرمز'} disabled={busy || !validEmail} onPress={send} />
          <TextButton color={t.tx} onPress={onSkip}>{skip}</TextButton>
        </View>
      }>
      <TopBar title={title} />
      <Txt size={16} lh={1.75} color={t.tx2}>نرسل لك رمز على إيميلك وتدخل فيه، بدون كلمة سر. ولو ما عندك حساب ينفتح لك واحد.</Txt>
      <Field label="الإيميل" value={email} onChangeText={setEmail} placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none"
        autoCorrect={false} autoComplete="email" textContentType="emailAddress" autoFocus maxLength={254}
        returnKeyType="send" onSubmitEditing={() => { if (!busy && validEmail) void send(); }} />
      {note}
      <Meta>كتبك وجلساتك وفوائدك تنحفظ في حسابك وتلقاها لو غيّرت جوالك. صور الصفحات تبقى على جوالك بس.</Meta>
    </Screen>,
  );
}
