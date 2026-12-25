import { createClient } from '@supabase/supabase-js';

/**
 * Set per build profile in eas.json, or in .env.local while developing. Both values are public by
 * design: what they can reach is limited by the rules in supabase/migrations. Never put a secret key here.
 * A build without them has no circles at all, and never contacts the server.
 */
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** No accounts yet, so there is no sign-in session to keep. */
export const supabase = SUPABASE_URL && KEY
  ? createClient(SUPABASE_URL, KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
  : null;

export const circlesEnabled = supabase !== null;
