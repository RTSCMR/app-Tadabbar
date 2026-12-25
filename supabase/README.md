# الباك إند (Supabase)

المشروع: `tadabbar` (فرانكفورت)، https://supabase.com/dashboard/project/puatwhuehewtptymngzb

## أضف حلقة بدون تحديث للتطبيق

لين تجهز لوحة التحكم، من Table Editor:

1. **الكتاب:** لو مو موجود في `books`، أضفه. الـ`id` أي نص إنجليزي قصير ما يتكرر.
2. **الحلقة:** صف جديد في `circles`: ‏`book_id`، و`starts_on`، و`ends_on`، و`capacity`. خل `status` على `draft`.
3. **المحطات:** صف لكل محطة في `circle_stations`: ‏`circle_id`، و`page`، و`title`، و`question`. العنوان يشوفه الكل، والسؤال ما يوصل إلا لعضو وصل الصفحة.
4. غيّر `status` إلى `published`. تطلع للناس أول ما يفتحون التطبيق. ولإخفائها خلّها `cancelled`.

## For developers

- `migrations/` is the source of truth. File names carry the versions recorded in the live project. Never edit an applied one, add a new file.
- `npm run test:db` runs the access rules on a throwaway local Postgres. No Docker or Supabase account needed.
- `circle_stations` has no read policy on purpose. `list_circles`, `circle_stations_for`, `join_circle` and `leave_circle` are `security definer` on purpose: they expose counts without names and keep locked questions on the server. The Supabase security advisor lists them as warnings.
- `circle_members.page` is written by the server only. Phase 2 (accounts and sync) will fill it from sessions.
- The URL and publishable key are in the `preview` profile of `eas.json`. `production` has none, so store builds show no circles until 1.1. For local work, put both in `.env.local`.
