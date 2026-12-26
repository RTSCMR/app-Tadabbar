import type { Circle } from '@/domain/circles';
import { SITE } from './links';

/** What "share Tadabbar with a friend" sends: an honest note and the app's page. */
export function inviteMessage(bookTitle?: string) {
  const book = bookTitle ? ` هالأيام أقرأ «${bookTitle}».` : '';
  return `أتابع قراءتي على تدبّر، يحسب جلساتي وما يزعل لو انقطعت.${book} جرّبه 📖\n${SITE}`;
}

/** The page at this address (site/join.html) opens the app on src/app/join.tsx. */
export const inviteLink = (code: string) => `${SITE}/join?code=${code}`;

/** What a friend receives to enter a private circle. The code is there for typing by hand. */
export function circleInviteMessage(c: Circle & { invite_code: string }) {
  return `تعال نقرأ «${c.title}» سوا في حلقة خاصة على تدبّر 📖\n${inviteLink(c.invite_code)}\nرمز الدعوة: ${c.invite_code}`;
}
