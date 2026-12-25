/** Apple's side of deleting an account: swaps a fresh authorization code for a token, then revokes it. */

export interface AppleKey { teamId: string; keyId: string; /** The .p8 file as text. */ privateKey: string }

const APPLE = 'https://appleid.apple.com';

const base64url = (data: string | ArrayBuffer) => {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** The signed note that proves the request comes from the app's developer. Good for five minutes. */
export async function clientSecret(key: AppleKey, clientId: string, now = Math.floor(Date.now() / 1000)) {
  // A key pasted into a form can arrive with its line breaks written out as \n.
  const der = atob(key.privateKey.replace(/-----[^-]+-----|\\n|\s/g, ''));
  const signer = await crypto.subtle.importKey(
    'pkcs8', Uint8Array.from(der, (c) => c.charCodeAt(0)), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'],
  );
  const head = base64url(JSON.stringify({ alg: 'ES256', kid: key.keyId }));
  const body = base64url(JSON.stringify({ iss: key.teamId, iat: now, exp: now + 300, aud: APPLE, sub: clientId }));
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signer, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${base64url(signature)}`;
}

/** True once Apple has dropped the link. `appleUser` is who the account belongs to: a code from another Apple ID is left alone. */
export async function revokeApple(code: string, appleUser: string, clientId: string, key: AppleKey, send: typeof fetch = fetch): Promise<boolean> {
  const client = { client_id: clientId, client_secret: await clientSecret(key, clientId) };
  const swap = await send(`${APPLE}/auth/token`, { method: 'POST', body: new URLSearchParams({ ...client, code, grant_type: 'authorization_code' }) });
  if (!swap.ok) {
    // invalid_client means the key in the secrets is wrong. invalid_grant means the code is old or came from another app, such as Expo Go.
    console.error('Apple refused the code:', (await swap.json().catch(() => null))?.error);
    return false;
  }
  const { refresh_token, id_token } = await swap.json();
  // Straight from Apple over TLS, so reading it is enough.
  const claims = JSON.parse(atob(String(id_token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
  if (claims.sub !== appleUser) return false;
  const revoke = await send(`${APPLE}/auth/revoke`, {
    method: 'POST', body: new URLSearchParams({ ...client, token: refresh_token, token_type_hint: 'refresh_token' }),
  });
  return revoke.ok;
}
