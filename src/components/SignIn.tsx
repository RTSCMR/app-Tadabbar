import * as Apple from 'expo-apple-authentication';
import * as WebBrowser from 'expo-web-browser';
import { ReactNode, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { sendCode, SignInError, signInWithApple, verifyCode } from '@/data/account';
import { CATALOG } from '@/data/catalog';
import { PRIVACY_URL, TERMS_URL } from '@/data/links';
import { digitsOnly } from '@/domain/arabic';
import { fonts, radius, useTheme, useThemeName } from '@/theme';
import { LinkButton, PrimaryButton, SecondaryButton, TextButton } from './Buttons';
import { Field } from './Field';
import { Screen } from './Screen';
import { TopBar } from './TopBar';
import { H1, Meta, Txt } from './Txt';

const PROBLEM: Record<SignInError, string> = {
  badEmail: 'تأكد من الإيميل، فيه شي ناقص.',
  badCode: 'الرمز غلط أو انتهى وقته. تأكد منه أو اطلب رمز جديد.',
  tooMany: 'طلبت رموز كثيرة. انتظر شوي وجرّب مرة ثانية.',
  notOpen: 'التسجيل مفتوح لفريق التجربة بس الحين.',
  otherAccount: 'هالجوال عليه قراءة حساب ثاني. ادخل بنفس الحساب الأول، أو امسح بيانات الجوال من «أنا» وابدأ من جديد.',
  offline: 'ما فيه اتصال بالإنترنت. جرّب مرة ثانية.',
  failed: 'ما ضبطت هالمرة. جرّب بعد شوي.',
};

/** Why the page opened: a new reader, one coming back on another phone, or a guest joining a circle or starting one. */
export type SignInReason = 'new' | 'back' | 'join' | 'create';
const COPY: Record<SignInReason, [string, string]> = {
  new: ['سوّ حسابك', 'كتبك وجلساتك وفوائدك ترجع لك لو غيّرت جوالك، وتقدر تنضم للحلقات.'],
  back: ['حيّاك من جديد', 'ادخل بنفس الطريقة اللي سجّلت فيها، وترجع لك كتبك وسلسلتك.'],
  join: ['سجّل عشان تنضم', 'قرّاء الحلقة يشوفون اسمك والصفحة اللي وصلتها، فتحتاج حساب.'],
  create: ['سجّل عشان تسوي حلقة', 'أصدقاؤك في الحلقة يشوفون اسمك والصفحة اللي وصلتها، فتحتاج حساب.'],
};

/** Seconds before another code can be asked for. The server refuses one sooner. */
const WAIT = 60;

const aboveKeyboard = (screen: ReactNode) => (
  <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>{screen}</KeyboardAvoidingView>
);

/** Apple or email, then the code sent to it. The same steps open a new account and an old one. */
export function SignIn({ why, onSkip, onBack, onDone }: {
  why: SignInReason; onSkip?: () => void; onBack: () => void; onDone: () => void | Promise<void>;
}) {
  const t = useTheme();
  const night = useThemeName() === 'night';
  const [step, setStep] = useState<'main' | 'email' | 'code'>('main');
  const [apple, setApple] = useState(Platform.OS === 'ios');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [problem, setProblem] = useState<SignInError | null>(null);
  const address = email.trim().toLowerCase();

  useEffect(() => {
    if (Platform.OS === 'ios') Apple.isAvailableAsync().then(setApple, () => setApple(false));
  }, []);
  useEffect(() => {
    if (!wait) return;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const go = (to: typeof step) => { setProblem(null); setStep(to); };
  const run = async (work: () => Promise<SignInError | 'cancelled' | null>, done: () => void | Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    const e = await work().catch((): SignInError => 'failed');
    if (!e) await done(); else if (e !== 'cancelled') setProblem(e);
    setBusy(false);
  };
  const send = () => run(
    async () => (/^\S+@\S+\.\S+$/.test(address) ? sendCode(address) : 'badEmail'),
    () => { setCode(''); setWait(WAIT); setStep('code'); },
  );
  const verify = () => run(() => verifyCode(address, code), onDone);

  const note = problem ? (
    <Txt size={15} weight={600} color={t.danger} center={step === 'main'} accessibilityRole="alert">{PROBLEM[problem]}</Txt>
  ) : null;

  if (step === 'code') {
    const ready = code.length >= 6 && !busy;
    return aboveKeyboard(
      <Screen edges={['top', 'bottom']} gap={16} footer={<PrimaryButton label={busy ? 'لحظة…' : 'ادخل'} disabled={!ready} onPress={() => void verify()} />}>
        <TopBar onBack={() => go('email')} />
        <View>
          <H1>اكتب الرمز</H1>
          <Txt size={16} lh={1.75} color={t.tx2}>أرسلناه على <Txt size={16} weight={700}>{address}</Txt></Txt>
          <LinkButton label="غيّر الإيميل" onPress={() => go('email')} />
        </View>
        <Field accessibilityLabel="الرمز" value={code} onChangeText={(v) => { setCode(digitsOnly(v, 10)); setProblem(null); }} error={!!problem}
          keyboardType="number-pad" autoFocus textContentType="oneTimeCode" autoComplete="one-time-code" onSubmitEditing={() => { if (ready) void verify(); }}
          style={{ height: 84, paddingHorizontal: 12, textAlign: 'center', writingDirection: 'ltr', fontFamily: fonts.head[700], fontSize: 34, letterSpacing: 6 }} />
        {note}
        <View>
          <Meta size={15}>ما وصلك؟ شف البريد غير المرغوب.</Meta>
          {wait ? <Meta size={15} style={{ minHeight: 44 }}>تقدر تطلب رمز جديد بعد {wait} ثانية</Meta> : <LinkButton label="أرسل رمز جديد" onPress={() => void send()} />}
        </View>
      </Screen>,
    );
  }

  if (step === 'email') {
    return aboveKeyboard(
      <Screen edges={['top', 'bottom']} gap={16} footer={<PrimaryButton label={busy ? 'لحظة…' : 'أرسل الرمز'} disabled={busy || !address} onPress={() => void send()} />}>
        <TopBar onBack={() => go('main')} />
        <View>
          <H1>وش إيميلك؟</H1>
          <Txt size={16} lh={1.75} color={t.tx2}>نرسل لك رمز تدخل فيه، بدون كلمة سر.</Txt>
        </View>
        <Field label="الإيميل" value={email} onChangeText={(v) => { setEmail(v); setProblem(null); }} error={!!problem} placeholder="name@example.com"
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" autoFocus maxLength={254}
          returnKeyType="send" onSubmitEditing={() => { if (address) void send(); }} style={{ textAlign: 'left', writingDirection: 'ltr', fontSize: 18 }} />
        {note}
      </Screen>,
    );
  }

  const [title, body] = COPY[why];
  const EmailButton = apple ? SecondaryButton : PrimaryButton;
  return (
    <Screen edges={['top', 'bottom']} gap={18}>
      <TopBar onBack={onBack} />
      <View style={{ flex: 1, minHeight: 12 }} />
      <Spines />
      <View style={{ gap: 6 }}>
        <H1 size={32}>{title}</H1>
        <Txt size={16} lh={1.75} color={t.tx2}>{body}</Txt>
      </View>
      <View style={{ gap: 12, marginTop: 8, opacity: busy ? 0.5 : 1 }} pointerEvents={busy ? 'none' : 'auto'}>
        {apple ? (
          <Apple.AppleAuthenticationButton onPress={() => void run(signInWithApple, onDone)} cornerRadius={radius.control} style={{ height: 56 }}
            buttonType={Apple.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={night ? Apple.AppleAuthenticationButtonStyle.WHITE : Apple.AppleAuthenticationButtonStyle.BLACK} />
        ) : null}
        <EmailButton label="كمّل بالإيميل" style={{ minHeight: 56 }} onPress={() => go('email')} />
        {onSkip ? <TextButton color={t.tx} onPress={onSkip}>أكمّل بدون حساب</TextButton> : null}
      </View>
      {note}
      <Meta size={13} center>بالمتابعة توافق على <Page url={TERMS_URL}>شروط الاستخدام</Page> و<Page url={PRIVACY_URL}>سياسة الخصوصية</Page></Meta>
    </Screen>
  );
}

const Page = ({ url, children }: { url: string; children: string }) => (
  <Txt size={13} weight={700} accessibilityRole="link" style={{ textDecorationLine: 'underline' }} onPress={() => { WebBrowser.openBrowserAsync(url).catch(() => {}); }}>{children}</Txt>
);

const SHELF = [['atomic', 50, 172, 17], ['granada', 58, 198, 19], ['ibn', 54, 184, 17], ['alchemist', 38, 150, 15], ['subtle', 44, 164, 15], ['bamboo', 48, 186, 17]] as const;

/** A row of books seen from their spines. */
function Spines() {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 206 }}>
      {SHELF.map(([id, w, h, size]) => {
        const b = CATALOG.find((c) => c.id === id)!;
        return (
          <View key={id} style={{ width: w, height: h, borderTopLeftRadius: 5, borderTopRightRadius: 5, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: b.cover, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ position: 'absolute', start: 0, top: 0, bottom: 0, width: 6, backgroundColor: 'rgba(0,0,0,0.14)' }} />
            {/* As wide as the spine is tall, then turned. */}
            <View style={{ width: h - 16, marginHorizontal: -h, transform: [{ rotate: '90deg' }] }}>
              <Txt head size={size} weight={700} color={b.ink} center lh={1.4} numberOfLines={1} adjustsFontSizeToFit>{b.title}</Txt>
            </View>
          </View>
        );
      })}
    </View>
  );
}
