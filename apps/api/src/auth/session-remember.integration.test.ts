import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createDatabaseClient, type Prisma } from '@lucy-spa/database';
import { parseApiEnvironment } from '@lucy-spa/server';
import type { PrismaService } from '../platform/prisma.service.js';
import { AuthThrottleService } from './auth-throttle.service.js';
import { generateCapability, capabilityDigest } from './crypto.js';
import { LoginService } from './login.service.js';
import { PasswordService } from './password.service.js';
import { SessionService } from './session.service.js';
import { validVnMobile } from '../testing/phone.js';

const PASSWORD = 'a calm lotus evening 2026';

// "Ghi nhớ đăng nhập" (Owner, 2026-10-30): the remembered flag is stored on the session row, carries the remember policy's lifetimes, survives a reauthentication and is immutable.
// Explicit opt-in like the other integration tests: ordinary unit tests never connect to PostgreSQL.
test(
  'remembered customer sign-in: lifetimes, idle policy, cookie lifetime, reauthentication and the immutable flag; all fixtures roll back',
  { skip: process.env['RUN_AUTH_INTEGRATION'] !== 'true' },
  async (context) => {
    const envPath = fileURLToPath(new URL('../../../../.env', import.meta.url));
    if (existsSync(envPath)) loadEnvFile(envPath);
    const databaseUrl = process.env['DATABASE_URL'];
    assert.ok(databaseUrl, 'DATABASE_URL required for explicit auth integration tests.');
    const ring = () => JSON.stringify({ 1: randomBytes(32).toString('base64url') });
    const environment = parseApiEnvironment({
      NODE_ENV: 'test',
      DATABASE_URL: databaseUrl,
      REDIS_URL: 'redis://localhost:6379',
      WEB_ORIGIN: 'http://localhost:3000',
      AUTH_ALLOW_INSECURE_LOCAL_COOKIE: 'true',
      AUTH_CSRF_ACTIVE_VERSION: '1',
      AUTH_CSRF_KEYS: ring(),
      AUTH_THROTTLE_ACTIVE_VERSION: '1',
      AUTH_THROTTLE_KEYS: ring(),
    });
    const database = createDatabaseClient(databaseUrl);
    const sessions = new SessionService({ client: database } as PrismaService, environment);
    const passwords = new PasswordService();
    const run = `remember-it-${randomUUID()}`;
    const userIds: string[] = [];
    const rollback = new Error('Intentional remember integration rollback');
    try {
      await database.$connect();
      const strongHash = await passwords.hashForSetting(PASSWORD);
      await assert.rejects(
        database.$transaction(
          async (tx) => {
            // The read-only calls (resolve, cookie lifetime) see the uncommitted rows through a service whose client is the transaction.
            const reader = new SessionService(
              { client: tx } as unknown as PrismaService,
              environment,
            );
            const service = new LoginService(
              { client: tx as unknown as PrismaService['client'] },
              {
                withTransaction: <T>(work: (t: Prisma.TransactionClient) => Promise<T>) => work(tx),
                rotateAuthenticated: (token, evidence, options) =>
                  sessions.rotateAuthenticated(token, evidence, options, tx),
                resolve: (token) => sessions.resolve(token, tx),
                resolveForMutation: (token) => sessions.resolveForMutation(token, tx),
                continueAfterCredentialChange: (t, previous, requestId, reason) =>
                  sessions.continueAfterCredentialChange(t, previous, requestId, reason),
              },
              passwords,
              new AuthThrottleService(environment),
            );
            await service.onModuleInit();
            const anonymous = async () => (await sessions.createAnonymous(tx)).token;
            const customer = async (label: string) => {
              const id = randomUUID();
              userIds.push(id);
              const email = `${run}-${label}@example.com`;
              await tx.user.create({
                data: {
                  id,
                  kind: 'CUSTOMER',
                  status: 'ACTIVE',
                  fullName: 'Nguyễn Thị Linh',
                  preferredLocale: 'vi',
                  emailCanonical: email,
                  emailDelivery: email,
                  emailVerifiedAt: new Date(),
                  phoneCanonical: validVnMobile(),
                  normalizationVersion: 1,
                  passwordHash: strongHash,
                  customerProfile: {
                    create: { dateOfBirth: new Date('1990-02-28'), address: '12 Lê Lợi' },
                  },
                },
                select: { id: true },
              });
              return { id, email };
            };
            const row = async (token: string) => {
              const digest = capabilityDigest(token);
              assert.ok(digest);
              return tx.session.findUniqueOrThrow({ where: { tokenHash: new Uint8Array(digest) } });
            };
            const seconds = (from: Date, to: Date) =>
              Math.round((to.getTime() - from.getTime()) / 1_000);

            await context.test(
              'a sign-in that is not remembered keeps the ordinary lifetimes and a browser-session cookie',
              async () => {
                const linh = await customer('plain');
                const { token } = await service.login(
                  linh.email,
                  PASSWORD,
                  await anonymous(),
                  `${run}-peer-a`,
                );
                const stored = await row(token);
                assert.equal(stored.remembered, false);
                assert.ok(
                  Math.abs(
                    seconds(stored.createdAt, stored.absoluteExpiresAt) -
                      environment.auth.absoluteTtlSeconds,
                  ) <= 2,
                );
                assert.equal(await reader.cookieLifetimeSeconds(token), undefined, 'no Max-Age');
              },
            );

            await context.test(
              'a remembered sign-in has the remember policy: the longer absolute lifetime, a cookie that lives exactly as long, and the longer idle limit',
              async () => {
                const linh = await customer('remembered');
                const { token } = await service.login(
                  linh.email,
                  PASSWORD,
                  await anonymous(),
                  `${run}-peer-b`,
                  undefined,
                  { realm: 'CUSTOMER', identifierType: 'EMAIL' },
                  true,
                );
                const stored = await row(token);
                assert.equal(stored.remembered, true);
                const lifetime = seconds(stored.createdAt, stored.absoluteExpiresAt);
                assert.ok(
                  Math.abs(lifetime - environment.auth.rememberAbsoluteTtlSeconds) <= 2,
                  `absolute ${String(lifetime)} s`,
                );
                assert.ok(lifetime > environment.auth.absoluteTtlSeconds);
                const cookie = await reader.cookieLifetimeSeconds(token);
                assert.ok(
                  cookie !== undefined &&
                    Math.abs(cookie - environment.auth.rememberAbsoluteTtlSeconds) <= 5,
                  `cookie ${String(cookie)} s`,
                );
                // Two days away is past the ordinary hour of idle but inside the remembered idle limit: the session still resolves; the same row without the flag would not.
                const days2 = new Date(Date.now() - 2 * 86_400_000);
                const twin = async (remembered: boolean) => {
                  const fresh = generateCapability();
                  const digest = capabilityDigest(fresh);
                  assert.ok(digest);
                  await tx.session.create({
                    data: {
                      tokenHash: new Uint8Array(digest),
                      kind: 'AUTHENTICATED',
                      userId: linh.id,
                      credentialVersion: stored.credentialVersion,
                      authzVersion: stored.authzVersion,
                      csrfKeyVersion: 1,
                      createdAt: new Date(days2.getTime() - 1_000),
                      lastActivityAt: days2,
                      absoluteExpiresAt: new Date(Date.now() + 86_400_000),
                      remembered,
                    },
                  });
                  return fresh;
                };
                assert.notEqual(
                  await reader.resolve(await twin(true)),
                  null,
                  'remembered: idle 2 days is allowed',
                );
                assert.equal(
                  await reader.resolve(await twin(false)),
                  null,
                  'ordinary: idle 2 days is over the 1 hour limit',
                );
              },
            );

            await context.test(
              'a reauthentication keeps the remembered flag and the original absolute lifetime',
              async () => {
                const linh = await customer('reauth');
                const first = await service.login(
                  linh.email,
                  PASSWORD,
                  await anonymous(),
                  `${run}-peer-c`,
                  undefined,
                  { realm: 'CUSTOMER', identifierType: 'EMAIL' },
                  true,
                );
                const before = await row(first.token);
                const next = await service.reauthenticate(first.token, PASSWORD, `${run}-peer-c`);
                const after = await row(next);
                assert.equal(after.remembered, true);
                assert.equal(after.absoluteExpiresAt.getTime(), before.absoluteExpiresAt.getTime());
                const cookie = await reader.cookieLifetimeSeconds(next);
                assert.ok(
                  cookie !== undefined && cookie > environment.auth.absoluteTtlSeconds,
                  'still a persistent cookie',
                );
              },
            );

            await context.test(
              'the flag is immutable, and an anonymous session can never carry it (the database says so)',
              async () => {
                const linh = await customer('immutable');
                const { token } = await service.login(
                  linh.email,
                  PASSWORD,
                  await anonymous(),
                  `${run}-peer-d`,
                  undefined,
                  { realm: 'CUSTOMER', identifierType: 'EMAIL' },
                  true,
                );
                const stored = await row(token);
                await tx.$executeRaw`SAVEPOINT immutable_flag`;
                await assert.rejects(
                  tx.session.update({ where: { id: stored.id }, data: { remembered: false } }),
                  /immutable|23514|Session rotation/,
                );
                await tx.$executeRaw`ROLLBACK TO SAVEPOINT immutable_flag`;
                const digest = capabilityDigest(generateCapability());
                assert.ok(digest);
                await tx.$executeRaw`SAVEPOINT anonymous_flag`;
                await assert.rejects(
                  tx.session.create({
                    data: {
                      tokenHash: new Uint8Array(digest),
                      kind: 'ANONYMOUS',
                      csrfKeyVersion: 1,
                      createdAt: new Date(Date.now() - 1_000),
                      lastActivityAt: new Date(Date.now() - 500),
                      absoluteExpiresAt: new Date(Date.now() + 900_000),
                      remembered: true,
                    },
                  }),
                  /sessions_remembered_authenticated|check constraint/i,
                );
                await tx.$executeRaw`ROLLBACK TO SAVEPOINT anonymous_flag`;
              },
            );

            throw rollback;
          },
          { timeout: 120_000 },
        ),
        (error: unknown) => error === rollback,
      );
      assert.equal(await database.user.count({ where: { id: { in: userIds } } }), 0);
      assert.equal(await database.session.count({ where: { userId: { in: userIds } } }), 0);
    } finally {
      await database.$disconnect();
    }
  },
);
