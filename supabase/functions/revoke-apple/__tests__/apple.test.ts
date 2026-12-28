/** @jest-environment node */
import { createPublicKey, generateKeyPairSync, verify } from 'crypto';
import { clientSecret, revokeApple } from '../apple';

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }) as string;
const key = { teamId: 'TEAM', keyId: 'KEY', privateKey: pem };
const read = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString());

test('signs the client secret the way Apple checks it', async () => {
  for (const privateKey of [pem, pem.replace(/\n/g, '\\n')]) {
    const [head, body, signature] = (await clientSecret({ ...key, privateKey }, 'app', 1000)).split('.');
    expect(read(head)).toEqual({ alg: 'ES256', kid: 'KEY' });
    expect(read(body)).toEqual({ iss: 'TEAM', iat: 1000, exp: 1300, aud: 'https://appleid.apple.com', sub: 'app' });
    const check = { key: createPublicKey(publicKey.export({ type: 'spki', format: 'pem' })), dsaEncoding: 'ieee-p1363' as const };
    expect(verify('sha256', Buffer.from(`${head}.${body}`), check, Buffer.from(signature, 'base64url'))).toBe(true);
  }
});

const apple = (sub: string, codeOk = true) => {
  const calls: { url: string; form: Record<string, string> }[] = [];
  const send = async (url: any, init: any) => {
    calls.push({ url, form: Object.fromEntries(init.body) });
    if (!url.endsWith('/token')) return new Response(null, { status: 200 });
    const id_token = `x.${Buffer.from(JSON.stringify({ sub, name: 'ريان؟' })).toString('base64url')}.x`;
    return codeOk ? Response.json({ refresh_token: 'r1', id_token }) : Response.json({ error: 'invalid_grant' }, { status: 400 });
  };
  return { calls, send: send as typeof fetch };
};

test('revokes the token of the account being deleted', async () => {
  const { calls, send } = apple('me');
  expect(await revokeApple('c1', 'me', 'app', key, send)).toBe(true);
  expect(calls.map((c) => c.url)).toEqual(['https://appleid.apple.com/auth/token', 'https://appleid.apple.com/auth/revoke']);
  expect(calls[0].form).toMatchObject({ client_id: 'app', code: 'c1', grant_type: 'authorization_code' });
  expect(calls[1].form).toMatchObject({ client_id: 'app', token: 'r1', token_type_hint: 'refresh_token' });
});

test('leaves another Apple ID alone, and reports a code Apple refuses', async () => {
  const other = apple('someone else');
  expect(await revokeApple('c1', 'me', 'app', key, other.send)).toBe(false);
  expect(other.calls).toHaveLength(1);
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  expect(await revokeApple('old', 'me', 'app', key, apple('me', false).send)).toBe(false);
  expect(log).toHaveBeenCalledWith(expect.any(String), 'invalid_grant');
});
