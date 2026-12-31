# الباك إند (Supabase)

المشروع: `tadabbar` (فرانكفورت)، https://supabase.com/dashboard/project/puatwhuehewtptymngzb

## أضف حلقة بدون تحديث للتطبيق

الأسهل من لوحة التحكم (`admin/`). ولو احتجت تسويها من Table Editor:

1. **الكتاب:** لو مو موجود في `books`، أضفه. الـ`id` أي نص إنجليزي قصير ما يتكرر.
2. **الحلقة:** صف جديد في `circles`: ‏`book_id`، و`starts_on`، و`ends_on`، و`capacity`. خل `status` على `draft`.
3. **المحطات:** صف لكل محطة في `circle_stations`: ‏`circle_id`، و`page`، و`title`، و`question`. العنوان يشوفه الكل، والسؤال ما يوصل إلا لعضو وصل الصفحة.
4. غيّر `status` إلى `published`. تطلع للناس أول ما يفتحون التطبيق. ولإخفائها خلّها `cancelled`.

## الحلقات الخاصة

يسويها القارئ من التطبيق على أي كتاب في مكتبته، وما يدخلها إلا اللي معه رمز الدعوة (`circles.invite_code`). تكفي 10 قرّاء، ولكل قارئ 5 حلقات شغالة كحد أعلى. ما تظهر في لوحة التحكم، بس الردود المبلّغ عنها فيها تظهر. لما يطلع آخر قارئ تنحذف الحلقة.

- الحلقة المنتهية تبقى عند أعضائها مع نقاشاتها للقراءة، ويقرأها التطبيق من `my_ended_circles()`.
- التطبيق يقرأ `app_circles()`. النسخ الأقدم تقرأ `list_circles()`، وترجع الحلقات العامة بس، فلا تحذفها.

## النقاشات المفتوحة

أي عضو في الحلقة يفتح نقاش بأي وقت، بدون ما يوصل محطة. تنحفظ في `circle_replies` مع ردود المحطات: ردود المحطة لها `station_id`، والنقاش المفتوح له `circle_id`، والردود اللي تحته لها `topic_id`. فالإبلاغ والحظر ولوحة التحكم تشملها. ما تعطي نقاط، والحد 30 مشاركة بالساعة لكل قارئ.

## ملاحظات القرّاء

بعد ما القارئ ينهي جلسته يقدر يشارك ملاحظته في حلقته. تنحفظ في `circle_replies` مثل النقاش المفتوح، ومعها `note_page`، فالردود والإبلاغ والحظر تشملها. تطلع مغطاة للي ما وصل صفحتها. التطبيق يقرأها من `circle_notes()`، وما تطلع في `circle_topics()`. النسخ الأقدم من التطبيق ما تشوفها. لو حذف القارئ ملاحظته تنحذف نسختها من الحلقة مع الردود اللي تحتها.

## التسجيل بالإيميل

التطبيق يطلب رمز، وقوالب Supabase الجاهزة ترسل رابط. والمشاريع المجانية الجديدة (من 3 يونيو 2026) ما تقدر تعدل القوالب إلا بعد ربط بريد خاص (SMTP). الترتيب:

1. وثّق الدومين في Resend وسوّ مفتاح API للإرسال فقط.
2. في Supabase: ‏Authentication ثم Email ثم SMTP Settings. ‏Host: `smtp.resend.com`، ‏Port: `465`، ‏Username: `resend`، والـPassword هو المفتاح. المفتاح سري، لا تحطه في الريبو.
3. في قالبي **Magic link or OTP** و**Confirm sign up**، بدّل الرابط بـ `{{ .Token }}`.

بدون SMTP خاص، Supabase ما يرسل إلا لإيميلات فريق المشروع.

## الدخول بآبل

في Authentication ثم Sign In / Providers ثم Apple، خانة Client IDs لازم فيها `store.tadabbar.app`. الدخول من داخل التطبيق ما يحتاج Secret Key.

للتجربة في Expo Go أضف `host.exp.Exponent`، و**احذفه قبل النشر**: وجوده يخلي السيرفر يقبل دخول آبل من أي تطبيق يشتغل داخل Expo Go.

## إلغاء ربط Apple عند حذف الحساب

Apple تطلب إننا نلغي الربط لما القارئ يحذف حسابه. الدالة `functions/revoke-apple` تسوي هالشي، وتحتاج مفتاح من حساب المطور (مرة وحدة):

1. في [Apple Developer](https://developer.apple.com/account/resources/authkeys/list): ‏Keys ثم +، وفعّل **Sign in with Apple** واختر `store.tadabbar.app`. نزّل ملف `.p8`. ينزل مرة وحدة بس، فاحفظه في مكان آمن.
2. في Supabase: ‏Edge Functions ثم Secrets، أضف:
   - `APPLE_PRIVATE_KEY`: محتوى ملف `.p8` كامل.
   - `APPLE_KEY_ID`: رقم المفتاح.
   - `APPLE_TEAM_ID`: رقم الفريق، من صفحة Membership.
3. الدالة منشورة. بعد أي تعديل عليها: `npx supabase functions deploy revoke-apple --project-ref puatwhuehewtptymngzb`

المفتاح سري، لا تحطه في الريبو ولا ترسله في محادثة. بدونه الحساب ينحذف عادي، والتطبيق يشرح للقارئ كيف يلغي الربط بنفسه من إعدادات الآيفون.

## راجع البلاغات

الأسهل من لوحة التحكم (`admin/`). ومن Supabase مباشرة:

الرد اللي يبلّغ عنه 3 قرّاء يختفي عن الكل لين تراجعه. آبل تطلب التصرف خلال 24 ساعة.

1. **البلاغات:** جدول `reply_reports`، و`reply_id` يوصلك للرد في `circle_replies`.
2. **القرار:** الرد سليم؟ رجّع `hidden` إلى `false`. مخالف؟ احذف الصف أو خلّ `hidden` على `true`.
3. **قارئ يكرر المخالفة:** Authentication ثم Users، واحظره (Ban user).
4. **كلمة نبي نمنعها:** أضفها في `banned_words` داخل schema اسمه `private`، بدون تشكيل، والهمزات ألف، والتاء المربوطة هاء.

## For developers

- `migrations/` is the source of truth. File names carry the versions recorded in the live project. Never edit an applied one, add a new file.
- `npm run test:db` runs the access rules on a throwaway local Postgres. No Docker or Supabase account needed.
- `circle_stations` has no read policy on purpose. `list_circles`, `circle_stations_for`, `join_circle`, `leave_circle`, `delete_my_account` and everything in `circle_life` are `security definer` on purpose: they expose counts without names and keep locked questions on the server. The Supabase security advisor lists them as warnings.
- `circle_members.page` is written by the server only. It follows the reader's page in `shelf`, scaled to the circle's edition.
- `circle_ranking` works points out from synced sessions and replies, and checks the page limits again. Phones never send points.
- `reader_settings`, `shelf`, `sessions` and `notes` are each reader's own copy of what is on their phone. Merging is in `src/domain/sync.ts`. Page photos are not uploaded.
- `reader_settings.goal_year` and `shelf.plan_year` hold the plan of a year. A planned book not opened yet is `paused` at page 0, so older versions of the app still show it.
- The URL and publishable key are in the `preview` and `production` profiles of `eas.json`. Store version 1.0 was built without them. `.env.development` holds both for `npx expo start`.
