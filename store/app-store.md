# تدبّر: ملف الإرسال لـ App Store (النسخة 1.0.0)

كل اللي تحتاجه في App Store Connect، جاهز للنسخ. القرار الأساسي: النسخة 1.0 كلها على الجهاز، بدون حسابات ولا سيرفر لنا (سيرفر Expo للتحديثات فقط). Supabase والتحديات في 1.1 (آخر الملف).

---

## 1. قبل ما ترسل (لازم بالترتيب)

- [x] **موقع Vercel منشور** (القسم 9). افتح هالروابط من جوالك، **وأنت مو مسجّل دخول في Vercel**، وتأكد إنها تفتح بدون صفحة دخول:
  - https://tadabbar-app.vercel.app/privacy
  - https://tadabbar-app.vercel.app/support
- [ ] **الإيميل** `customerservice@tadabbar.store` يستقبل رسائل فعلًا. آبل ممكن تراسلك عليه.
- [ ] **جرّب على آيفون حقيقي** (Expo Go أو TestFlight):
  - صلاحية الكاميرا: اسمح، ثم ارفض، ثم «افتح الإعدادات».
  - مسح باركود كتاب حقيقي.
  - إرفاق صورة صفحة من الكاميرا ومن الصور.
  - تسكير التطبيق وفتحه: البيانات والصور باقية.
  - «مسح بياناتي من هالجهاز».
- [ ] **لقطات الشاشة** من استخدام حقيقي (القسم 6).
- [ ] **بعد القبول:** حط رابط App Store في `site/index.html` مكان التعليق `APP_STORE_LINK`.

---

## 2. معلومات التطبيق

| الحقل | القيمة | ملاحظة |
|---|---|---|
| Name | **تدبّر: رفيقك في القراءة** | 23 حرف من 30 |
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

خصوصيتك
ما فيه حسابات ولا تسجيل دخول. كتبك وفوائدك وصورك تبقى على جهازك، وما نرفعها لأي مكان.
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

## 4. التصنيف العمري (Age Rating): النتيجة 4+

جاوب **None / No** على كل البنود:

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
| Contests | None | |
| Unrestricted Web Access | **No** | الروابط الوحيدة صفحات الخصوصية والدعم، وتفتح في متصفح داخلي ثابت. ما فيه متصفح حر |
| User-Generated Content | **No** | الفوائد خاصة على جهاز المستخدم، وما يشوفها أحد غيره |
| Messaging and Chat | No | |
| Advertising | No | |
| Parental Controls / Age Assurance | No | |
| Made for Kids | **No** | لا تختار Kids Category |

---

## 5. App Privacy (Nutrition Labels): بيانات EAS Update فقط

التطبيق صار فيه `expo-updates`، وهو يسأل سيرفر Expo عن التحديثات. حسب [توثيق Expo](https://docs.expo.dev/eas-update/store-privacy-declarations/)، جاوب بـ **Yes, we collect data from this app**، واختر نوعين فقط:

| النوع | الغرض | مرتبط بالهوية؟ | للتتبع؟ |
|---|---|---|---|
| Device ID (رقم عشوائي) | App Functionality، Analytics | لا | لا |
| Crash Data | App Functionality | لا | لا |

غير كذا ما ينجمع شي.

**التبرير** (تحققت منه في الكود):

- ما فيه حسابات، ولا تحليلات، ولا إعلانات، ولا أي SDK يتتبع. وما فيه ATT، لأنه ما فيه تتبع أصلًا.
- كل البيانات (الكتب، الجلسات، الفوائد، الصور) محفوظة محليًا: AsyncStorage، والصور في مجلد Documents داخل التطبيق.
- **البحث عن كتاب:** الاسم أو رقم الـ ISBN يروح مباشرة من الجهاز لـ Google Books API عشان يرجع بيانات الكتاب.
  - ما يمر على سيرفر لنا، وما نحفظه، وما يرتبط بهوية.
  - تعريف آبل لـ «Collect» هو نقل البيانات من الجهاز بطريقة تسمح لك أو لشريكك بالوصول لها لفترة أطول من خدمة الطلب لحظيًا. وهذا ما ينطبق هنا.
- **المشاركة:** تفتح Share Sheet الأصلي، والمستخدم يختار وين يرسل. ما نستقبل شي.

> إذا أضفت Supabase أو أي تحليلات في 1.1، لازم تحدّث هذا القسم وصفحة الخصوصية قبل الإرسال.

---

## 6. لقطات الشاشة

**المقاسات المطلوبة:**

| الجهاز | المقاس |
|---|---|
| iPhone 6.9″ (إلزامي) | 1320 × 2868، عمودي |
| iPhone 6.5″ (لو طلبها) | 1284 × 2778 أو 1242 × 2688 |

- العدد: 3 إلى 10. الأفضل 5 أو 6.

**الترتيب المقترح.** صوّرها من الجهاز نفسه بعد أسبوع استخدام حقيقي، عشان تطلع بأرقام واقعية:

1. **اليوم:** السلسلة وزر «ابدأ».
2. **الجلسة:** المؤقت شغال.
3. **سجّل جلستك:** الصفحة وفائدة مكتوبة.
4. **النتيجة:** الصفحات والسلسلة.
5. **مكتبتي:** كتب تقرأها وكتب موقوفة.
6. **أنا:** الإحصائيات والهدف.

**ممنوع (2.3):**

- شاشات أو مميزات مو موجودة: لا تحديات، ولا ربع، ولا تذكير.
- إطار آيفون مرسوم فيه أزرار غير حقيقية.
- لقطات من الويب.

---

## 7. App Review Information

- **Sign-in required:** لا. اترك Demo Account فاضي.
- **Contact:** اسمك، رقمك، و`customerservice@tadabbar.store`.
- **Notes** (بالإنجليزي، انسخها كما هي):

```
Thank you for reviewing Tadabbar (تدبّر), an Arabic reading-habit app.

NO ACCOUNT NEEDED. There is no sign-in, no server and no user accounts. All data (books, reading sessions, notes and page photos) is stored only on the device. "Me > مسح بياناتي من هالجهاز" erases everything.

HOW TO TEST (about 2 minutes):
1. Tap "ابدأ" (Start), pick any book, tap "التالي" (Next), type a name and tap "ابدأ أول جلسة" (Start first session).
2. The reading timer starts. Tap "أنهيت الجلسة" (Finished), enter the page you reached (e.g. 10), optionally write a note and attach a page photo, then "احفظ الجلسة" (Save).
3. You will see the result screen and the streak. The Library tab ("مكتبتي") shows progress; open a book to pause/resume it.
4. Add a book: Library > "أضف كتاب" (Add book). You can scan the ISBN barcode on the back of any printed book, search by title (e.g. "Atomic Habits" or ISBN 9780735211292), or add it manually.

PERMISSIONS: The camera is requested only when the user taps "scan barcode" or "photograph page". Photo library access uses the system picker. If permission is denied, the app explains why and offers Settings or manual entry. No microphone, location, contacts or tracking.

NETWORK: Book search uses the public Google Books API directly from the device; nothing is sent to our own servers (we have none). The app also checks Expo's update service (EAS Update) for bug-fix updates, with a random install ID and no personal data. Everything else works offline.

NATIVE FEATURES: native camera barcode scanning, photo capture and picker, on-device file storage, haptics, the system share sheet, and native navigation with right-to-left Arabic layout.

No payments, no ads, no third-party analytics, no AI features.
```

---

## 8. Export Compliance

`ITSAppUsesNonExemptEncryption = false` موجود في `app.json`، فآبل ما بتسألك كل مرة. لو سألت: **No**. التطبيق ما يستخدم إلا HTTPS القياسي من النظام.

---

## 9. موقع Vercel (منشور)

- المشروع: `tadabbar-app` في فريق Vercel حقك. الرابط: https://tadabbar-app.vercel.app
- حماية Vercel (تسجيل الدخول) **مطفية** لهالمشروع، عشان المراجع يفتح الصفحات بدون حساب.
- الموقع انرفع كملفات مباشرة، لأن حساب Vercel مو مربوط بـ GitHub. يعني **أي تعديل على مجلد `site/` ما ينشر تلقائيًا**.
- عشان يصير النشر تلقائي مع كل push:
  1. ثبّت GitHub integration في Vercel: Settings ← Git.
  2. اربط المشروع بالريبو `RTSCMR/app-Tadabbar`.
  3. خلّ Root Directory = `site`.
- لو ربطت دومين (مثل `tadabbar.store`)، غيّر `SITE` في `src/data/links.ts` والروابط في هذا الملف قبل البناء.

## 10. البناء والإرسال (EAS)

تحتاج **Apple Developer Program** (99$ سنويًا) بنفس حساب Apple ID.

**1. سجّل الدخول في EAS:**

```bash
npx eas-cli@latest login
```

**2. اربط المشروع.** هذي مرة وحدة، وتضيف `projectId` في `app.json`:

```bash
npx eas-cli@latest init
```

**3. ابنِ نسخة الإنتاج.** EAS يسألك عن حساب آبل ويسوي الشهادات تلقائيًا:

```bash
npx eas-cli@latest build -p ios --profile production
```

**4. ارفع البناء لـ App Store Connect:**

```bash
npx eas-cli@latest submit -p ios --latest
```

**5. TestFlight وبعدها المراجعة:**

- جرّب البناء من TestFlight على جوالك. هذي أول مرة تشتغل فيها نسخة الإنتاج الحقيقية.
- عبّي الأقسام 2 إلى 8.
- اختر البناء واضغط **Add for Review**.

ملاحظات:

- رقم البناء (Build Number) يزيد تلقائيًا (`autoIncrement`)، ومحفوظ عند EAS (`appVersionSource: remote`).
- لتحديث لاحق، غيّر `version` في `app.json` (مثلًا `1.0.1`).

---

## 11. وش انفحص في هالجولة

**تم:**

- أيقونة خاصة بدل أيقونة Expo.
- إخفاء المميزات اللي ما تشتغل، وكودها محفوظ في `src/later/`:
  - تبويب التحديات.
  - «عندي حساب».
  - خطوة الربع.
  - خيارات الظهور.
  - التذكير.
- رسائل واضحة لرفض الصلاحيات وانقطاع النت.
- حفظ الصور داخل التطبيق بدل الكاش.
- Privacy Manifest.
- إلغاء صلاحية المايك.
- روابط الخصوصية والدعم داخل التطبيق.

**ما يقدر ينفحص إلا على جهاز:**

- صلاحيات iOS الحقيقية.
- الكاميرا والباركود.
- بقاء الصور بعد إعادة التشغيل.
- نشر Vercel.

---

## 12. لما تجي 1.1 (Supabase + التحديات)

إضافة حسابات ومحتوى مشترك تفرض شروط جديدة من آبل. جهّزها مع الميزة نفسها، مو بعدها:

- **حساب تجريبي** للمراجع في App Review Information (2.1).
- **حذف الحساب من داخل التطبيق**، مع كل بياناته على السيرفر (5.1.1(v)).
- **Sign in with Apple** إذا أضفت دخول Google أو غيره (4.8).
- **التحديات والحلقات** فيها محتوى من المستخدمين يشوفه غيرهم (1.2). تحتاج:
  - شروط استخدام يوافق عليها المستخدم.
  - إبلاغ عن محتوى.
  - حظر مستخدم.
  - فلترة.
  - تواصل للرد خلال 24 ساعة.
- **التذكير:** طلب صلاحية الإشعارات وقت تفعيله بس، مو أول ما يفتح التطبيق.
- **تحديث App Privacy:** بيانات الحساب (Contact Info، User ID)، وUser Content، وغيرها.
- **تحديث صفحة الخصوصية** و`PrivacyInfo` لو أضفت SDK جديد.

التفاصيل والملفات المؤجلة في `src/later/README.md`.
