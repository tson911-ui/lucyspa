import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiClient } from '../api/client';
import { customerLogin } from './auth';

// "Ghi nhớ đăng nhập" (Owner, 2026-10-30): the checkbox asks the server for the remember policy; nothing but a boolean in the request body travels (no password kept, nothing in localStorage), and an unticked box sends no `rememberMe` key at all.
function recordingClient() {
  const bodies: Record<string, unknown>[] = [];
  const fetcher = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/api/v1/auth/login')) bodies.push(JSON.parse(String(init?.body)));
    return Promise.resolve(
      new Response(
        JSON.stringify(
          url.endsWith('/api/v1/auth/context')
            ? { csrfToken: 'token', authenticated: false }
            : {
                id: 'x',
                kind: 'CUSTOMER',
                displayName: 'Linh',
                locale: 'vi',
                authorization: { version: 1 },
              },
        ),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
  }) as typeof fetch;
  return { api: new ApiClient({ fetch: fetcher }), bodies };
}

test('an unticked box sends no rememberMe key; a ticked one sends rememberMe: true and nothing else changes', async () => {
  const { api, bodies } = recordingClient();
  await customerLogin(api, ' linh@example.com ', 'a calm lotus evening 2026');
  await customerLogin(api, 'linh@example.com', 'a calm lotus evening 2026', false);
  await customerLogin(api, 'linh@example.com', 'a calm lotus evening 2026', true);
  assert.equal(bodies.length, 3);
  assert.deepEqual(bodies[0], {
    realm: 'CUSTOMER',
    identifierType: 'EMAIL',
    identifier: 'linh@example.com',
    password: 'a calm lotus evening 2026',
  });
  assert.equal('rememberMe' in bodies[0]!, false);
  assert.equal('rememberMe' in bodies[1]!, false);
  assert.deepEqual(bodies[2], { ...bodies[0], rememberMe: true });
});
