# مؤجّل لإصدار 1.1

هذي الشاشات تحتاج حسابات وسيرفر (Supabase) عشان تشتغل فعلًا، فطلّعناها من مسارات التطبيق في 1.0
عشان ما تظهر للمراجع كميزة معلنة وما تشتغل (App Review 2.1 / 2.3.1).

- `Challenges.tsx`: تبويب التحديات (الحلقة، المحطات، تبادل الفوائد). يرجع كـ `src/app/(tabs)/challenges.tsx` ويُضاف لـ `ITEMS` في `src/app/(tabs)/_layout.tsx`.
- `OnboardingFriends.tsx`: خطوة «اقرأ مع ربعك». ترجع كـ `src/app/(onboarding)/friends.tsx`، و`books.tsx` يودي لها، و`Steps` ترجع 3.

لما ترجع: لازم حساب تجريبي للمراجع، حذف الحساب من داخل التطبيق، إبلاغ وحظر وفلترة للمحتوى، وشروط استخدام.

## Moving saved data to an account (1.1)

Version 1.0 already saves data so it can be uploaded later without loss:

- Every book, session and note has its own stable id (`books`, `sessions`, `faidas` in `src/data/store.ts`). Upload them as they are, keyed by `(user_id, id)`, so uploading twice never duplicates.
- `session.createdAt`, `faida.createdAt`, `shelf[bookId].updatedAt` and `profile.updatedAt` are in milliseconds. When the same item exists on two phones, keep the copy with the newer `updatedAt`.
- The streak and points are not stored. They are computed from `sessions`, so they come back correct after upload.
- Photos are files in `Documents/pages/`, and notes refer to them as `local:<name>` (`src/data/photos.ts`). Upload each file to storage, then replace the reference.
- Data deleted before sign-in was never uploaded, so it needs no tombstone. After sign-in, deletes have to be synced (for example with a `deletedAt` column).
- Any change to the saved shape: raise `STORE_VERSION` in `src/data/migrate.ts` and add a step there, with a test in `src/data/__tests__/migrate.test.ts`.
