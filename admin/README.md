# لوحة تدبّر

لوحة المدير: الحلقات والكتب، الإعلانات، القرّاء، البلاغات والكلمات الممنوعة. صفحات ثابتة بدون بناء، تنشرها Vercel من مجلد `admin`.

- **الدخول:** برمز يوصل الإيميل، وما يدخل إلا إيميل موجود في جدول `private.admins`. لإضافة مدير، من SQL Editor في Supabase: ‏`insert into private.admins (email) values ('…');` بحروف صغيرة. لا تكتب الإيميلات في الريبو، لأنه عام.
- **الحماية:** في السيرفر، مو في الصفحة. كل دالة `admin_*` في `supabase/migrations` تبدأ بـ `private.require_admin()`، و`supabase/tests/admin.sql` يتأكد إن أي قارئ عادي ينرفض منها كلها.
- **الخصوصية:** نص الفوائد وأسماء كتب القارئ ما توصل للوحة. لو تغيّر هذا، تتغير صفحة الخصوصية معه.
- **في التطبيق:** الإعلان والحلقات المميزة يوصلون عن طريق `app_home()`.

For developers: no build step and no dependencies. `api.js` holds the project URL and publishable key, both public by design, and the CSP in `vercel.json` only allows that host.
