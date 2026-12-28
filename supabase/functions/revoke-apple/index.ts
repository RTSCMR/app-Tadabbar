// Runs on Supabase (Deno). How to switch it on: supabase/README.md.
import { withSupabase } from 'npm:@supabase/server@1';
import { revokeApple } from './apple.ts';

const CLIENT_ID = 'store.tadabbar.app';

/** Called by the app just before an account made with Apple is deleted. Answers { revoked }, never blocks the deletion. */
export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const teamId = Deno.env.get('APPLE_TEAM_ID');
    const keyId = Deno.env.get('APPLE_KEY_ID');
    const privateKey = Deno.env.get('APPLE_PRIVATE_KEY');
    const { code } = await req.json().catch(() => ({}));
    if (!teamId || !keyId || !privateKey || typeof code !== 'string') return Response.json({ revoked: false });

    const { data } = await ctx.supabaseAdmin.auth.admin.getUserById(ctx.userClaims!.id);
    const appleUser = data.user?.identities?.find((i) => i.provider === 'apple')?.identity_data?.sub;
    if (!appleUser) return Response.json({ revoked: false });

    const revoked = await revokeApple(code, appleUser, CLIENT_ID, { teamId, keyId, privateKey }).catch((e) => {
      console.error('Could not reach Apple or read the key:', (e as Error).name);
      return false;
    });
    return Response.json({ revoked });
  }),
};
