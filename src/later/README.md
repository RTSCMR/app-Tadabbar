# مؤجّل لإصدار 1.1

هذي الشاشات تحتاج شغل على السيرفر (Supabase) عشان تشتغل فعلًا، فطلّعناها من مسارات التطبيق في 1.0
عشان ما تظهر للمراجع كميزة معلنة وما تشتغل (App Review 2.1 / 2.3.1).

- `Challenges.tsx`: تبويب التحديات (الحلقة، المحطات، تبادل الفوائد). يرجع كـ `src/app/(tabs)/challenges.tsx` ويُضاف لـ `ITEMS` في `src/app/(tabs)/_layout.tsx`.
- `OnboardingFriends.tsx`: خطوة «اقرأ مع ربعك». ترجع كـ `src/app/(onboarding)/friends.tsx`، و`books.tsx` يودي لها، و`Steps` ترجع 3.

لما ترجع: لازم حساب تجريبي للمراجع، إبلاغ وحظر وفلترة للمحتوى، وشروط استخدام.

الحسابات وحذف الحساب والانضمام للحلقات صارت في التطبيق (`src/data/account.ts`).

## Still to move to the account

- Photos are files in `Documents/pages/`, and notes refer to them as `local:<name>` (`src/data/photos.ts`). Upload each file to storage, then replace the reference.
- Any change to the saved shape: raise `STORE_VERSION` in `src/data/migrate.ts` and add a step there, with a test in `src/data/__tests__/migrate.test.ts`.
