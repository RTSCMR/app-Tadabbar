import { SITE } from './links';

/** What "share Tadabbar with a friend" sends: an honest note and the app's page. */
export function inviteMessage(bookTitle?: string) {
  const book = bookTitle ? ` هالأيام أقرأ «${bookTitle}».` : '';
  return `أتابع قراءتي على تدبّر، يحسب جلساتي وما يزعل لو انقطعت.${book} جرّبه 📖\n${SITE}`;
}
