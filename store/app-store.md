# تدبّر: ملف الإرسال لـ App Store (تحديث 1.1.0)

كل اللي تحتاجه في App Store Connect لتحديث 1.1، جاهز للنسخ. الجديد فيه: التصميم الجديد، والحسابات، والحلقات. النسخة 1.0 المنشورة ما فيها حسابات.

---

## 1. قبل ما ترسل (بالترتيب)

- [x] **مفتاح Apple** لإلغاء الربط عند حذف الحساب (انحفظ وقبلته Apple، وباقي نشوف الإلغاء كامل في TestFlight). الخطوات في `supabase/README.md`.
- [ ] **احذف `host.exp.Exponent`** من Client IDs حق Apple في Supabase، بعد ما تخلص التجربة في Expo Go.
- [x] **اقرأ الشروط والخصوصية** في `site/terms.html` و`site/privacy.html` وتأكد إنك موافق على كل اللي فيها.
- [x] **انشر الموقع** (القسم 9). انتشر في 25 ديسمبر 2026. افتح هالروابط من جوالك وأنت مو مسجّل دخول في Vercel:
  - https://tadabbar-app.vercel.app/terms
  - https://tadabbar-app.vercel.app/privacy
  - https://tadabbar-app.vercel.app/support
- [ ] **خطة Supabase:** المشروع على الخطة المجانية، وتوقف المشروع إذا قل نشاطه، وما فيها نسخ احتياطي. راجع [الأسعار](https://supabase.com/pricing) قبل الإطلاق.
- [ ] **جرّب من TestFlight** على آيفون حقيقي:
  - حدّث فوق نسخة 1.0 وفيها كتب وفوائد، وتأكد إنها باقية.
  - ابحث عن كتاب بالاسم. البحث كان معطّل في أول بناء لـ 1.0 لأن مفتاح Google Books ما كان في EAS.
  - سجّل بـ Apple، وبالإيميل، وبدون حساب.
  - انضم لحلقة، واكتب رد، وبلّغ، واحظر.
  - احذف الحساب. لازم يختفي تدبّر من إعدادات الآيفون ← اسمك ← تسجيل الدخول باستخدام Apple.
- [ ] **لقطات شاشة جديدة** (القسم 6)، لأن الشكل تغيّر.
- [ ] **حلقة مميّزة منشورة** ومفتوحة للانضمام وقت المراجعة، وفيها محطة قريبة من بداية الكتاب وردود، عشان المراجع يشوف النقاش.
- [x] **مفتاح Resend للبلاغات** محفوظ في Vault باسم `resend_api_key`، عشان يوصلك إيميل لما يجي بلاغ.

---

## 2. معلومات التطبيق

| الحقل | القيمة | ملاحظة |
|---|---|---|
| Name | **تدبّر: رفيقك في القراءة** | 23 حرف من 30. محفوظ في App Store Connect، لا تغيّره |
| Subtitle | **جلسات قراءة وفوائد تبقى لك** | 26 حرف من 30 |
| Bundle ID | `store.tadabbar.app` | |
| SKU | `tadabbar-ios-1` | أي نص فريد |
| Primary Language | Arabic | |
| Primary Category | **Books** | |
| Secondary Category | **Education** | |
| Price | Free | بدون مشتريات داخل التطبيق |
| Availability | كل الدول، أو السعودية والخليج بالبداية | |
| Devices | iPhone فقط | `supportsTablet: false` |

**Keywords** (88 بايت من 100، والعربي يحسب بايتين للحرف):

```
قراءة,كتب,عادة,مكتبة,فوائد,سلسلة,مؤقت,باركود,هدف
```

**Promotional Text** (تقدر تغيّره بدون مراجعة):

```
اقرأ عشر دقايق كل يوم، وخلّ تدبّر يحسب لك الصفحات ويحفظ فوائدك.
```

**Description:**

```
تدبّر يساعدك تقرأ كل يوم، شوي شوي، وتحتفظ بالشي اللي علق معك.

ابدأ جلسة
اختر كتابك واضغط «ابدأ». المؤقت يمشي وأنت تقرأ، ولما تخلص تكتب وين وصلت. تدبّر يحسب الصفحات والوقت ويحدّث تقدّمك في الكتاب.

سلسلة تسامحك
كل يوم تقرأ فيه يزيد سلسلتك. وإذا فاتك يوم، عندك يومين حماية كل أسبوع ما تنقطع فيها السلسلة. وإذا انقطعت، تقدر ترجّعها بثلاث أيام قراءة.

فوائدك لك
اكتب الفكرة اللي علقت معك من الجلسة، وأرفق صورة الصفحة لو تبي. كل فائدة محفوظة مع الكتاب ورقم الصفحة.

مكتبتك
أضف كتابك بمسح الباركود، أو بالبحث بالاسم، أو يدوي. وقّف كتاب ما عجبك بدون ما تخسر مكانك، ورجّعه متى ما بغيت.

هدفك
حدد كم دقيقة تقرأ في اليوم، وكم كتاب تبي تخلص هالسنة، وتابع وش أنجزت.

اقرأ مع غيرك
انضم لحلقة على كتاب، وشف ترتيبك فيها. في الطريق محطات نقاش، وكل محطة تنفتح لما توصل صفحتها، فما أحد يحرق عليك الكتاب.

حسابك اختياري
بدون حساب، قراءتك تبقى على جهازك. ومعه ترجع لك كتبك وجلساتك وفوائدك على أي جوال. صور الصفحات ما نرفعها أبدًا. وتقدر تحذف حسابك من داخل التطبيق.
```

**الوصف الإنجليزي:** صفحة المتجر لها لغتين، العربي وEnglish (U.S.). احذف منها أي كلام يقول إن التطبيق بدون حسابات، وبدّل فقرة PRIVATE BY DESIGN بهذي:

```
CIRCLES
Join a circle reading the same book, follow the ranking, and share your take at each station of the book.

OPTIONAL ACCOUNT
Use Tadabbar without an account and everything stays on your device. Create one to keep your reading and notes across phones. You can delete it anytime.
```

**What's New (وش الجديد في 1.1):**

```
شكل جديد: كل كتاب له لونه.
حسابك: سجّل وترجع لك قراءتك لو غيّرت جوالك. التسجيل اختياري.
الحلقات: اقرأ كتاب مع غيرك، وناقشه في محطات تنفتح لك لما توصلها.
```

**What's New بالإنجليزي (English U.S.):**

```
A new look: every book has its own color.
Your account: sign up and your reading comes back on a new phone. It is optional.
Circles: read a book with others and discuss it at stations that open as you reach them.
```

---

## 3. الروابط

| الحقل | الرابط |
|---|---|
| Privacy Policy URL | https://tadabbar-app.vercel.app/privacy |
| Support URL | https://tadabbar-app.vercel.app/support |
| Marketing URL (اختياري) | https://tadabbar-app.vercel.app |
| Copyright | © 2026 تدبّر |

---

## 4. التصنيف العمري (Age Rating)

تغيّر عن 1.0 لأن القرّاء يشوفون كلام بعض. غيّر بند User-Generated Content، وApp Store Connect يحسب العمر من إجاباتك. الباقي **None / No**:

| البند | الإجابة | السبب |
|---|---|---|
| Cartoon or Fantasy Violence | None | |
| Realistic Violence | None | |
| Prolonged Graphic or Sadistic Violence | None | |
| Profanity or Crude Humor | None | |
| Mature/Suggestive Themes | None | |
| Horror/Fear Themes | None | |
| Medical/Treatment Information | None | |
| Alcohol, Tobacco, or Drug Use | None | |
| Simulated Gambling | None | |
| Sexual Content or Nudity | None | |
| Contests | None | الترتيب في الحلقة نقاط بس، بدون جوائز |
| Unrestricted Web Access | **No** | الروابط الوحيدة صفحات الخصوصية والدعم، وتفتح في متصفح داخلي ثابت. ما فيه متصفح حر |
| User-Generated Content | **Yes** | ردود محطات النقاش يشوفها أعضاء الحلقة. فيه فلترة وإبلاغ وحظر |
| Messaging and Chat | No | ما فيه رسائل خاصة ولا محادثة مباشرة |
| Advertising | No | |
| Parental Controls / Age Assurance | No | |
| Made for Kids | **No** | لا تختار Kids Category |

---

## 5. App Privacy (Nutrition Labels)

جاوب بـ **Yes, we collect data from this app**، واختر هذي الأنواع:

| النوع في App Store Connect | وش هو عندنا | الغرض | مرتبط بالهوية؟ | للتتبع؟ |
|---|---|---|---|---|
| Contact Info: Email Address | إيميل الحساب | App Functionality | **نعم** | لا |
| Contact Info: Name | الاسم اللي يشوفه أعضاء الحلقة | App Functionality | **نعم** | لا |
| Identifiers: User ID | رقم الحساب | App Functionality | **نعم** | لا |
| User Content: Other User Content | الكتب والجلسات والفوائد والردود | App Functionality | **نعم** | لا |
| Identifiers: Device ID | رقم عشوائي لتحديثات Expo | App Functionality، Analytics | لا | لا |
| Diagnostics: Crash Data | أخطاء تشغيل التحديثات | App Functionality | لا | لا |

آخر نوعين من [توثيق Expo](https://docs.expo.dev/eas-update/store-privacy-declarations/). نفس الجدول مكتوب في `privacyManifests` داخل `app.json`، فلو غيّرت واحد غيّر الثاني.

- **صور الصفحات** ما تنرفع، فلا تختار Photos.
- **البحث عن كتاب** يروح من الجهاز لـ Google Books بدون هوية، وما نحفظه.
- ما فيه إعلانات ولا أدوات تحليل ولا تتبّع، فما نحتاج ATT.

---

## 6. لقطات الشاشة

**المقاسات المطلوبة:**

| الجهاز | المقاس |
|---|---|
| iPhone 6.9″ (إلزامي) | 1320 × 2868، عمودي |
| iPhone 6.5″ (لو طلبها) | 1284 × 2778 أو 1242 × 2688 |

- في 1.0 (17 ديسمبر 2026) الخانة المطلوبة كانت «iPhone with Dynamic Island (medium display)»، ورفضت 1290 × 2796 وقبلت **1206 × 2622**. امش على المقاس اللي يطلبه App Store Connect وقت الرفع.
- لقطات iPhone 13 Pro مقاسها 1170 × 2532، فتحتاج تكبير للمقاس المطلوب.
- العدد: 3 إلى 10. الأفضل 5 أو 6.

**الترتيب المقترح.** صوّرها من الجهاز نفسه بعد أسبوع استخدام حقيقي، عشان تطلع بأرقام واقعية:

1. **اليوم:** السلسلة وزر «ابدأ».
2. **الجلسة:** المؤقت شغال.
3. **سجّل جلستك:** الصفحة وفائدة مكتوبة.
4. **النتيجة:** الصفحات والسلسلة.
5. **الحلقة:** الترتيب ومحطات النقاش.
6. **مكتبتي:** كتب تقرأها وكتب موقوفة.

**ممنوع (2.3):**

- شاشات أو مميزات مو موجودة: لا تذكير، ولا تحديات بين الأصدقاء، ولا تبادل فوائد.
- أسماء أو ردود قرّاء حقيقيين بدون إذنهم.
- إطار آيفون مرسوم فيه أزرار غير حقيقية.
- لقطات من الويب.

---

## 7. App Review Information

- **Sign-in required:** لا. التطبيق يشتغل بدون حساب، والمراجع يقدر يسجّل بـ Apple في ثواني.
- **الحساب التجريبي:** الدخول برمز على الإيميل، يعني ما فيه كلمة سر نعطيها للمراجع. الملاحظات تحت تشرح له يدخل بـ Apple. لو طلبت Apple حساب جاهز، نجهّز واحد وقتها.
- **Contact:** اسمك، رقمك، و`customerservice@tadabbar.store`.
- **Notes** (بالإنجليزي، انسخها كما هي):

```
Thank you for reviewing Tadabbar (تدبّر), an Arabic reading-habit app.

NEW IN 1.1: a new design, optional accounts, and public reading circles with moderated discussions.

ACCOUNTS ARE OPTIONAL. Every personal reading feature works without one: tap "أكمّل بدون حساب" (Continue without an account). An account is needed only to sync to another phone and to join a circle. There is no password: use Sign in with Apple, or "كمّل بالإيميل" (Continue with email) and enter the code we send to that address.

HOW TO TEST:
1. Tap "ابدأ" (Start). Use Sign in with Apple, or continue without an account.
2. Pick a book, tap "التالي" (Next), type a name, tap "ابدأ أول جلسة" (Start first session). Tap "أنهيت الجلسة" (Finished), enter the page you reached, then "احفظ الجلسة" (Save).
3. Circles: open the "التحديات" (Challenges) tab, choose a circle, tap "انضم للحلقة" (Join). Each discussion opens once you log a session that reaches its page.

USER-GENERATED CONTENT (1.2): replies in circle discussions are the only content other users see. The terms, with no tolerance for abusive content, are linked where users sign up and must be accepted before the first reply. Links and a list of offensive words are refused before posting. The menu on each reply reports it (hidden for that user at once, for everyone after 3 reports) or blocks its author. New reports email us, and we act on them within 24 hours from an admin panel that can remove replies and ban users. Contact: customerservice@tadabbar.store

ACCOUNT DELETION (5.1.1(v)): Me tab "أنا" > "احذف حسابي" (Delete my account). It is immediate, removes all server data, and revokes the Sign in with Apple token.

PERMISSIONS: The camera is requested only when the user taps "scan barcode" or "photograph page". Page photos stay on the device. No microphone, location, contacts or tracking.

No payments, no ads, no third-party analytics, no AI features.
```

---

## 8. Export Compliance

`ITSAppUsesNonExemptEncryption = false` موجود في `app.json`، فآبل ما بتسألك كل مرة. لو سألت: **No**. التطبيق ما يستخدم إلا HTTPS القياسي من النظام.

---

## 9. موقع Vercel

- المشروع: `tadabbar-app` في فريق Vercel حقك. الرابط: https://tadabbar-app.vercel.app
- حماية Vercel (تسجيل الدخول) **مطفية** لهالمشروع، عشان المراجع يفتح الصفحات بدون حساب.
- النسخة المنشورة حاليًا تخص 1.1.
- الموقع انرفع كملفات مباشرة، لأن حساب Vercel مو مربوط بـ GitHub. يعني **أي تعديل على مجلد `site/` ما ينشر تلقائيًا**.
- صفحة الروابط `site/links.html` (رابط البايو في تيك توك) تفتح على `/links`، وما لها رابط من باقي الصفحات. **كل نشر يستبدل الموقع كامل**، فأي ملف مو موجود في `site/` أو ناقص من قائمة النشر يختفي.
- صفحة الدعوة `site/join.html` هي اللي تفتح الحلقات الخاصة من الروابط اللي يرسلها القرّاء (`/join?code=…`). لازم تكون في كل نشر، ولا تتعطل الدعوات.
- عشان يصير النشر تلقائي مع كل push:
  1. ثبّت GitHub integration في Vercel: Settings ← Git.
  2. اربط المشروع بالريبو `RTSCMR/app-Tadabbar`.
  3. خلّ Root Directory = `site`.
- لو ربطت دومين (مثل `tadabbar.store`)، غيّر `SITE` في `src/data/links.ts` والروابط في هذا الملف قبل البناء.

## 10. البناء والإرسال (EAS)

من مجلد المشروع:

```bash
npx eas-cli@latest build -p ios --profile production
npx eas-cli@latest submit -p ios --latest
```

بعدها في App Store Connect:

1. سوّ إصدار جديد رقمه **1.1.0**.
2. جرّب البناء من TestFlight (القسم 1).
3. عبّي الأقسام 2 إلى 7، واختر البناء، واضغط **Add for Review**.

ملاحظات:

- تسجيل الدخول بـ Apple فيه كود أصلي، فما ينفع يوصل لنسخة 1.0 بتحديث `eas update`. رقم الإصدار الجديد يمنع هالشي، لأن `runtimeVersion` مربوط فيه.
- **تحديث بدون نسخة جديدة** (كلام وشاشات بس، ورقم الإصدار نفسه): `eas update` ما يقرأ مفاتيح `eas.json`، فلازم تنكتب مع الأمر، وإلا تختفي الحسابات والحلقات عند القرّاء. والأمر ينشر الفرع المفتوح على جهازك، فأول سطر ينقلك للفرع الأساسي. السطر الثاني يتأكد إن مفتاح البحث موجود، ولو ناقص يوقف قبل النشر:

  ```bash
  git checkout package-lock.json && git fetch origin && git checkout claude/focused-pascal-88kmeg && git pull && npm install && \
  npx eas-cli@latest env:exec production 'test -n "$EXPO_PUBLIC_GOOGLE_BOOKS_KEY"' && \
  EXPO_PUBLIC_SUPABASE_URL=https://puatwhuehewtptymngzb.supabase.co \
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_GRbT_CBEj5xxUBjka55V0g_gka8zll7 \
  npx eas-cli@latest update --channel production --environment production --platform ios --message "وصف التحديث"
  ```

  بعد النشر قارن رقم `Commit` اللي يطلع لك بآخر commit في الفرع الأساسي.
- رقم البناء (Build Number) يزيد تلقائيًا ومحفوظ عند EAS.
- لو Apple طلبت تفعيل Sign in with Apple للـ App ID، خلّ EAS يفعّله لما يسألك وقت البناء.

---

## 11. بعد القبول

- راجع البلاغات كل يوم من لوحة التحكم (`admin/`). يوصلك إيميل بالبلاغات الجديدة إذا مفتاح Resend محفوظ في Vault، وإحنا كاتبين إننا نرد خلال 24 ساعة.
- احذف سطر «الحلقات والحسابات تجيك مع التحديث 1.1» من `site/index.html` وانشر الموقع.
