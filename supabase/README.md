# الباك إند (Supabase)

المشروع: `tadabbar` (فرانكفورت)، https://supabase.com/dashboard/project/puatwhuehewtptymngzb

## أضف حلقة بدون تحديث للتطبيق

لين تجهز لوحة التحكم، من Table Editor:

1. **الكتاب:** لو مو موجود في `books`، أضفه. الـ`id` أي نص إنجليزي قصير ما يتكرر.
2. **الحلقة:** صف جديد في `circles`: ‏`book_id`، و`starts_on`، و`ends_on`، و`capacity`. خل `status` على `draft`.
3. **المحطات:** صف لكل محطة في `circle_stations`: ‏`circle_id`، و`page`، و`title`، و`question`. العنوان يشوفه الكل، والسؤال ما يوصل إلا لعضو وصل الصفحة.
4. غيّر `status` إلى `published`. تطلع للناس أول ما يفتحون التطبيق. ولإخفائها خلّها `cancelled`.

## التسجيل بالإيميل

التطبيق يطلب رمز، لكن قوالب Supabase ترسل رابط. من Authentication ثم Emails، خلّ `{{ .Token }}` في قالبي **Magic link** و**Confirm sign up**.

بريد Supabase الجاهز ما يرسل إلا لإيميلات أعضاء فريق المشروع، وعدد قليل في الساعة. قبل ما نفتح التسجيل للناس لازم SMTP خاص فينا.

## For developers

- `migrations/` is the source of truth. File names carry the versions recorded in the live project. Never edit an applied one, add a new file.
- `npm run test:db` runs the access rules on a throwaway local Postgres. No Docker or Supabase account needed.
- `circle_stations` has no read policy on purpose. `list_circles`, `circle_stations_for`, `join_circle`, `leave_circle` and `delete_my_account` are `security definer` on purpose: they expose counts without names and keep locked questions on the server. The Supabase security advisor lists them as warnings.
- `circle_members.page` is written by the server only. It follows the reader's page in `shelf`, scaled to the circle's edition.
- `reader_settings`, `shelf`, `sessions` and `notes` are each reader's own copy of what is on their phone. Merging is in `src/domain/sync.ts`. Page photos are not uploaded.
- The URL and publishable key are in the `preview` profile of `eas.json`. `production` has none, so store builds show no circles or accounts until 1.1. For local work, put both in `.env.local`.
