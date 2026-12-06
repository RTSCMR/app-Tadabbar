/** Invite links open the app (or the store page) and drop the friend into your circle. */
export const INVITE_BASE = 'https://tadabbar.app/i/';

export function inviteMessage(bookTitle?: string, code = 'new') {
  const book = bookTitle ? `«${bookTitle}»` : 'كتابي';
  return `أقرأ ${book} على تدبّر. تعال نقرأه سوا في حلقة وحدة 📖\n${INVITE_BASE}${code}`;
}
