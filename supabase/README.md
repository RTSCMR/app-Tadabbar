# الباك إند (Supabase)

المشروع: `tadabbar` (فرانكفورت)، https://supabase.com/dashboard/project/puatwhuehewtptymngzb

## أضف حلقة بدون تحديث للتطبيق

لين تجهز لوحة التحكم، من Table Editor:

1. **الكتاب:** لو مو موجود في `books`، أضفه. الـ`id` أي نص إنجليزي قصير ما يتكرر.
2. **الحلقة:** صف جديد في `circles`: ‏`book_id`، و`starts_on`، و`ends_on`، و`capacity`. خل `status` على `draft`.
3. **المحطات:** صف لكل محطة في `circle_stations`: ‏`circle_id`، و`page`، و`title`، و`question`. العنوان يشوفه الكل، والسؤال ما يوصل إلا لعضو وصل الصفحة.
4. غيّر `status` إلى `published`. تطلع للناس أول ما يفتحون التطبيق. ولإخفائها خلّها `cancelled`.

## التسجيل بالإيميل

التطبيق يطلب رمز، وقوالب Supabase الجاهزة ترسل رابط. والمشاريع المجانية الجديدة (من 3 يونيو 2026) ما تقدر تعدل القوالب إلا بعد ربط بريد خاص (SMTP). الترتيب:

1. وثّق الدومين في Resend وسوّ مفتاح API للإرسال فقط.
2. في Supabase: ‏Authentication ثم Email ثم SMTP Settings. ‏Host: `smtp.resend.com`، ‏Port: `465`، ‏Username: `resend`، والـPassword هو المفتاح. المفتاح سري، لا تحطه في الريبو.
3. في قالبي **Magic link or OTP** و**Confirm sign up**، بدّل الرابط بـ `{{ .Token }}`.

بدون SMTP خاص، Supabase ما يرسل إلا لإيميلات فريق المشروع.

## الدخول بآبل

في Authentication ثم Sign In / Providers ثم Apple، خانة Client IDs لازم فيها `store.tadabbar.app`. الدخول من داخل التطبيق ما يحتاج Secret Key.

للتجربة في Expo Go أضف `host.exp.Exponent`، و**احذفه قبل النشر**: وجوده يخلي السيرفر يقبل دخول آبل من أي تطبيق يشتغل داخل Expo Go.

## راجع البلاغات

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
- The URL and publishable key are in the `preview` profile of `eas.json`. `production` has the same pair since 1.1, so store builds have accounts and circles. `.env.development` holds both for `npx expo start`.
