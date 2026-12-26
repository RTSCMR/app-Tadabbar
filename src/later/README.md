# مؤجّل لإصدار 1.1

هذي الشاشة تحتاج شغل على السيرفر (Supabase) عشان تشتغل فعلًا، فطلّعناها من مسارات التطبيق في 1.0
عشان ما تظهر للمراجع كميزة معلنة وما تشتغل (App Review 2.1 / 2.3.1).

- `OnboardingFriends.tsx`: خطوة «اقرأ مع أصدقائك». ترجع كـ `src/app/(onboarding)/friends.tsx`، و`books.tsx` يودي لها، و`Steps` ترجع 3.

لما ترجع: لازم حساب تجريبي للمراجع، وشروط استخدام.

الحسابات وحذف الحساب والانضمام للحلقات صارت في التطبيق (`src/data/account.ts`)، ومعها تبويب التحديات والنقاش والإبلاغ والحظر (`src/data/discussion.ts`). تبادل الفوائد بين شخصين باقي.

## Still to move to the account

- Photos are files in `Documents/pages/`, and notes refer to them as `local:<name>` (`src/data/photos.ts`). Upload each file to storage, then replace the reference.
- Any change to the saved shape: raise `STORE_VERSION` in `src/data/migrate.ts` and add a step there, with a test in `src/data/__tests__/migrate.test.ts`.
