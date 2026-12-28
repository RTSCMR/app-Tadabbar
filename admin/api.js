// Talks to Supabase directly. Both values are public by design (see src/data/supabase.ts):
// every admin_* function on the server checks who is asking. Never put a secret key here.
const URL_ = 'https://puatwhuehewtptymngzb.supabase.co';
const KEY = 'sb_publishable_GRbT_CBEj5xxUBjka55V0g_gka8zll7';
const STORE = 'tadabbar-admin';

export class ApiError extends Error {}

const read = () => { try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; } };
const save = (s) => localStorage.setItem(STORE, JSON.stringify({
  access_token: s.access_token, refresh_token: s.refresh_token, email: s.user?.email ?? '', expires_at: Date.now() + s.expires_in * 1000,
}));

async function post(path, body, token) {
  let res;
  try {
    res = await fetch(URL_ + path, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('offline');
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* an error page, not JSON */ }
  if (!res.ok) {
    const e = new ApiError(data?.message ?? data?.error_code ?? data?.msg ?? 'unknown');
    e.status = res.status;
    throw e;
  }
  return data;
}

export const session = () => read();
export const signOut = () => {
  const s = read();
  localStorage.removeItem(STORE);
  if (s) post('/auth/v1/logout?scope=local', {}, s.access_token).catch(() => {});
};
export const sendCode = (email) => post('/auth/v1/otp', { email, create_user: true });
export const verifyCode = async (email, token) => save(await post('/auth/v1/verify', { type: 'email', email, token }));

let refreshing = null;
async function token(force = false) {
  const s = read();
  if (!s) throw new ApiError('signed_out');
  if (!force && s.expires_at - Date.now() > 60_000) return s.access_token;
  refreshing ??= post('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token })
    .then(save)
    .catch((e) => {
      if (e.message === 'offline' || e.status >= 500) throw e;
      // Another tab may have renewed it first.
      if (read()?.refresh_token !== s.refresh_token) return;
      localStorage.removeItem(STORE);
      throw new ApiError('signed_out');
    })
    .finally(() => { refreshing = null; });
  await refreshing;
  return token();
}

/** Calls a database function as the signed-in owner. */
export async function rpc(name, args = {}) {
  const path = `/rest/v1/rpc/${name}`;
  try {
    return await post(path, args, await token());
  } catch (e) {
    if (e.status !== 401) throw e;
    return post(path, args, await token(true));
  }
}
