import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

/**
 * Set per build profile in eas.json, or in .env.development for `expo start`. Both values are public by
 * design: what they can reach is limited by the rules in supabase/migrations. Never put a secret key here.
 * A build without them has no accounts or circles, and never contacts the server.
 */
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase = SUPABASE_URL && KEY
  ? createClient(SUPABASE_URL, KEY, { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  : null;

export const online = supabase !== null;
