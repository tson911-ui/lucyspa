import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { test } from 'node:test';
import type { ApiErrorResponse, CurrentAccountResponse } from '@lucy-spa/contracts';
import { parseApiEnvironment } from '@lucy-spa/server';
import { Test } from '@nestjs/testing';
import { pino } from 'pino';
import request from 'supertest';
import { AppModule } from '../app.module.js';
import { configureHttp } from '../platform/configure-http.js';
import { InfrastructureService } from '../platform/infrastructure.service.js';
import { AuthError } from './auth.error.js';
import { csrfToken, generateCapability } from './crypto.js';
import { LoginService } from './login.service.js';
import { RateLimitedError } from './registration.service.js';
import { sessionPrincipal, type SessionRecord } from './session.policy.js';
import { SessionService } from './session.service.js';

const account: CurrentAccountResponse = {
  id: randomUUID(),
  kind: 'CUSTOMER',
  displayName: 'Nguyễn Thị Linh',
  locale: 'vi',
  authorization: { version: 1, grants: [], denies: [] },
};
const credentials = {
  realm: 'CUSTOMER',
  identifierType: 'EMAIL',
  identifier: 'linh@example.com',
  password: 'a calm lotus evening 2026',
};

test('login and logout enforce CSRF, strict DTOs, cookie rotation and generic failures', async () => {
  const environment = parseApiEnvironment({
    NODE_ENV: 'production',
    MEDIA_STORAGE_DIR: '/var/lib/lucy-spa/media',
    DATABASE_URL: 'postgresql://localhost/test',
    REDIS_URL: 'redis://localhost:6379',
    WEB_ORIGIN: 'https://spa.example',
    AUTH_CSRF_KEYS: JSON.stringify({ 1: randomBytes(32).toString('base64url') }),
    AUTH_CSRF_ACTIVE_VERSION: '1',
    AUTH_THROTTLE_KEYS: JSON.stringify({ 1: randomBytes(32).toString('base64url') }),
    AUTH_THROTTLE_ACTIVE_VERSION: '1',
  });
  const token = generateCapability();
  const now = new Date(Date.now() - 100);
  const record: SessionRecord = {
    id: randomUUID(),
    kind: 'ANONYMOUS',
    userId: null,
    credentialVersion: null,
    authzVersion: null,
    csrfKeyVersion: 1,
    createdAt: now,
    lastActivityAt: now,
    absoluteExpiresAt: new Date(Date.now() + 900_000),
    revokedAt: null,
    reauthenticatedAt: null,
    remembered: false,
    user: null,
  };
  const issued = generateCapability();
  const logins: unknown[][] = [];
  const revoked: unknown[][] = [];
  let loginResult: Error | null = null;
  let revokeFails = false;
  // What the session service says the cookie of the new token should live: nothing for an ordinary sign-in, the remaining seconds for a remembered one.
  let cookieLifetime: number | undefined;
  const module = await Test.createTestingModule({
    imports: [AppModule.forRoot(environment, pino({ level: 'silent' }))],
  })
    .overrideProvider(InfrastructureService)
    .useValue({})
    .overrideProvider(SessionService)
    .useValue({
      resolve: (supplied: string | undefined) =>
        Promise.resolve(
          supplied === token ? sessionPrincipal(record, new Date(), environment.auth) : null,
        ),
      revoke: (...args: unknown[]) => {
        revoked.push(args);
        return revokeFails ? Promise.reject(new Error('driver detail')) : Promise.resolve(true);
      },
      cookieLifetimeSeconds: () => Promise.resolve(cookieLifetime),
    })
    .overrideProvider(LoginService)
    .useValue({
      login: (...args: unknown[]) => {
        logins.push(args);
        return loginResult
          ? Promise.reject(loginResult)
          : Promise.resolve({ token: issued, account });
      },
    })
    .compile();
  const app = module.createNestApplication({ logger: false });
  configureHttp(app, environment, pino({ level: 'silent' }));
  await app.init();
  const server = app.getHttpServer() as Server;
  const headers = {
    Origin: environment.webOrigin,
    Cookie: `${environment.auth.cookieName}=${token}`,
    'X-CSRF-Token': csrfToken(record.id, token, environment.auth.csrfKeys.get(1)!),
  };
  try {
    // Login and logout are unsafe methods: forged or missing CSRF/origin fails first.
    await request(server).post('/api/v1/auth/login').send(credentials).expect(403);
    await request(server)
      .post('/api/v1/auth/login')
      .set({ ...headers, 'X-CSRF-Token': generateCapability() })
      .send(credentials)
      .expect(403);
    await request(server).post('/api/v1/auth/logout').send({}).expect(403);
    assert.equal(logins.length + revoked.length, 0);

    for (const invalid of [
      { ...credentials, realm: 'ADMIN' },
      { ...credentials, identifierType: 'EMPLOYEE_ID' },
      { ...credentials, userId: randomUUID() },
      { ...credentials, password: 123 },
    ]) {
      await request(server).post('/api/v1/auth/login').set(headers).send(invalid).expect(400);
    }
    assert.equal(logins.length, 0);

    const success = await request(server)
      .post('/api/v1/auth/login')
      .set(headers)
      .send(credentials)
      .expect(200);
    assert.deepEqual(success.body, account);
    assert.equal(success.headers['cache-control'], 'no-store');
    const cookie = String(success.headers['set-cookie']?.[0]);
    assert.equal(cookie, `__Host-lucy_session=${issued}; Path=/; HttpOnly; SameSite=Lax; Secure`);
    assert.equal(logins[0]?.[0], credentials.identifier);
    assert.equal(logins[0]?.[1], credentials.password);
    assert.equal(logins[0]?.[2], token, 'the current pre-auth session is the one rotated');
    assert.equal(logins[0]?.[6], false, 'not remembered unless the body says so');

    // "Ghi nhớ đăng nhập" (Owner, 2026-10-30): a customer may ask for it; the cookie then lives as long as the session (Max-Age), and only then.
    cookieLifetime = 2_592_000;
    const remembered = await request(server)
      .post('/api/v1/auth/login')
      .set(headers)
      .send({ ...credentials, rememberMe: true })
      .expect(200);
    assert.equal(logins[1]?.[6], true, 'rememberMe reaches the service');
    assert.equal(
      String(remembered.headers['set-cookie']?.[0]),
      `__Host-lucy_session=${issued}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=2592000`,
    );
    cookieLifetime = undefined;
    const declined = await request(server)
      .post('/api/v1/auth/login')
      .set(headers)
      .send({ ...credentials, rememberMe: false })
      .expect(200);
    assert.equal(logins[2]?.[6], false);
    assert.doesNotMatch(String(declined.headers['set-cookie']?.[0]), /Max-Age/);
    // A remembered flag that is not a boolean, or asked in the workforce realm, is refused before any password is checked.
    const before = logins.length;
    for (const invalid of [
      { ...credentials, rememberMe: 'yes' },
      { ...credentials, rememberMe: 1 },
      { ...credentials, realm: 'WORKFORCE', rememberMe: true },
    ]) {
      await request(server).post('/api/v1/auth/login').set(headers).send(invalid).expect(400);
    }
    assert.equal(logins.length, before);

    for (const [error, status, code] of [
      [new AuthError('AUTHENTICATION_FAILED'), 401, 'AUTHENTICATION_FAILED'],
      [new RateLimitedError(900), 429, 'RATE_LIMITED'],
      [new AuthError('SERVICE_UNAVAILABLE'), 503, 'SERVICE_UNAVAILABLE'],
    ] as const) {
      loginResult = error;
      const failed = await request(server)
        .post('/api/v1/auth/login')
        .set(headers)
        .send(credentials)
        .expect(status);
      const body = failed.body as ApiErrorResponse;
      assert.equal(body.code, code);
      assert.equal(failed.headers['set-cookie'], undefined);
      assert.equal(JSON.stringify(body).includes(credentials.identifier), false);
      assert.equal(JSON.stringify(body).includes(credentials.password), false);
      assert.equal(failed.headers['retry-after'], status === 429 ? '900' : undefined);
    }

    await request(server).post('/api/v1/auth/logout').set(headers).send({ all: true }).expect(400);
    const loggedOut = await request(server)
      .post('/api/v1/auth/logout')
      .set(headers)
      .send({})
      .expect(204);
    assert.equal(revoked.length, 1);
    assert.equal(revoked[0]?.[0], token);
    assert.equal(
      String(loggedOut.headers['set-cookie']?.[0]),
      '__Host-lucy_session=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0',
    );

    revokeFails = true;
    const unavailable = await request(server)
      .post('/api/v1/auth/logout')
      .set(headers)
      .send({})
      .expect(503);
    assert.equal((unavailable.body as ApiErrorResponse).code, 'SERVICE_UNAVAILABLE');
    assert.equal(JSON.stringify(unavailable.body).includes('driver'), false);
  } finally {
    await app.close();
  }
});
