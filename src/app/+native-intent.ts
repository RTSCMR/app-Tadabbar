import { cleanInviteCode } from '@/domain/circles';

/**
 * Invite links arrive as tadabbar://?invite=CODE and open src/app/join.tsx.
 * Not as tadabbar://join: a phone that has not loaded that screen yet would show an error page, while this address
 * opens its home, where it picks up the update.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  const invite = /[?&]invite=([^&#]+)/.exec(path)?.[1];
  return invite ? `/join?code=${cleanInviteCode(invite) || 'x'}` : path;
}
