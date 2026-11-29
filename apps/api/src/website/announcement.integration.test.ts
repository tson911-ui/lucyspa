import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { loadEnvFile } from 'node:process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { WebsiteAnnouncementInput } from '@lucy-spa/contracts';
import {
  createDatabaseClient,
  syncPermissionCatalog,
  type PermissionCode,
  type Prisma,
} from '@lucy-spa/database';
import { LocalDiskMediaStorage, parseApiEnvironment } from '@lucy-spa/server';
import { AuthThrottleService } from '../auth/auth-throttle.service.js';
import { AuthError } from '../auth/auth.error.js';
import { PasswordService } from '../auth/password.service.js';
import { SessionService } from '../auth/session.service.js';
import type { PrismaService } from '../platform/prisma.service.js';
import { appointForFixture, isAdministrative } from '../testing/organization-fixture.js';
import { validVnMobile } from '../testing/phone.js';
import { AnnouncementService } from './announcement.service.js';
import { PublicWebsiteService } from './popup.service.js';

// Explicit opt-in: ordinary unit/HTTP tests do not connect to PostgreSQL.
test(
  'announcements: permission, validation, order, limit, settings, public reads; all fixtures roll back',
  { skip: process.env['RUN_AUTH_INTEGRATION'] !== 'true' },
  async () => {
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
    const run = randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase();
    const userIds: string[] = [];
    const rollback = new Error('Intentional announcement integration rollback');
    try {
      await database.$connect();
      const itemCount = await database.websiteAnnouncement.count();
      const settingsBefore = await database.websiteAnnouncementSettings.findUnique({
        where: { id: 1 },
      });
      const hash = await new PasswordService().hashForSetting('a calm lotus evening 2026');
      await assert.rejects(
        database.$transaction(
          async (tx) => {
            let savepoints = 0;
            const isolated = async <T>(work: () => Promise<T>): Promise<T> => {
              const name = `command_${++savepoints}`;
              await tx.$executeRawUnsafe(`SAVEPOINT ${name}`);
              try {
                const result = await work();
                await tx.$executeRawUnsafe(`RELEASE SAVEPOINT ${name}`);
                return result;
              } catch (error) {
                await tx.$executeRawUnsafe(`ROLLBACK TO SAVEPOINT ${name}`);
                throw error;
              }
            };
            const runner = {
              withTransaction: <T>(work: (t: Prisma.TransactionClient) => Promise<T>) =>
                isolated(() => work(tx)),
              withExclusiveTransaction: <T>(work: (t: Prisma.TransactionClient) => Promise<T>) =>
                isolated(() => work(tx)),
              resolveForMutation: (token: string) => sessions.resolveForMutation(token, tx),
              resolve: (token: string | undefined) => sessions.resolve(token, tx),
            };
            const throttle = new AuthThrottleService(environment);
            const announcements = new AnnouncementService(runner, throttle);
            const site = new PublicWebsiteService(
              runner,
              throttle,
              new LocalDiskMediaStorage(tmpdir()),
            );
            // A dev database may hold announcements; none of them may influence these cases (rolled back with the rest).
            await tx.websiteAnnouncement.deleteMany();
            await syncPermissionCatalog(tx);
            const permissions = new Map(
              (await tx.permission.findMany({ select: { id: true, code: true } })).map((row) => [
                row.code as string,
                row.id,
              ]),
            );
            let sequence = 0;
            const principal = async (kind: 'EMPLOYEE' | 'CUSTOMER') => {
              const id = randomUUID();
              userIds.push(id);
              sequence += 1;
              await tx.user.create({
                data: {
                  id,
                  kind,
                  status: 'ACTIVE',
                  fullName: `Fixture ${sequence}`,
                  preferredLocale: 'vi',
                  emailCanonical: `ann-${sequence}-${run.toLowerCase()}@example.com`,
                  emailDelivery: `ann-${sequence}-${run.toLowerCase()}@example.com`,
                  emailVerifiedAt: kind === 'CUSTOMER' ? new Date() : null,
                  phoneCanonical: validVnMobile(),
                  normalizationVersion: 1,
                  passwordHash: hash,
                  ...(kind === 'EMPLOYEE'
                    ? {
                        employeeProfile: {
                          create: {
                            employeeCodeCanonical: `AN-${sequence}-${run}`,
                            dateOfBirth: new Date('1994-01-01'),
                            address: 'Fixture',
                          },
                        },
                      }
                    : {
                        customerProfile: {
                          create: { dateOfBirth: new Date('1994-01-01'), address: 'Fixture' },
                        },
                      }),
                },
                select: { id: true },
              });
              return id;
            };
            const grantRole = async (
              userId: string,
              codes: PermissionCode[],
              branchId?: string,
            ) => {
              sequence += 1;
              const role = await tx.role.create({
                data: {
                  code: `AN_${run}_${sequence}`,
                  displayNameVi: 'Vai trò',
                  displayNameEn: 'Role',
                  permissions: {
                    create: codes.map((code) => ({ permissionId: permissions.get(code)! })),
                  },
                },
                select: { id: true },
              });
              await tx.userRoleAssignment.create({
                data: {
                  userId,
                  roleId: role.id,
                  scopeKind: branchId ? 'BRANCH' : 'GLOBAL',
                  branchId: branchId ?? null,
                },
              });
              if (isAdministrative(codes)) await appointForFixture(tx, userId, branchId);
            };
            const login = async (userId: string) => {
              const user = await tx.user.findUniqueOrThrow({
                where: { id: userId },
                select: { credentialVersion: true, authzVersion: true },
              });
              const anonymous = await sessions.createAnonymous(tx);
              return (
                await sessions.rotateAuthenticated(
                  anonymous.token,
                  {
                    userId,
                    passwordHash: hash,
                    credentialVersion: user.credentialVersion,
                    authzVersion: user.authzVersion,
                  },
                  { reauthenticated: false },
                  tx,
                )
              ).token;
            };
            const actor = async (codes: PermissionCode[], branchScope?: string) => {
              const id = await principal('EMPLOYEE');
              if (codes.length > 0) await grantRole(id, codes, branchScope);
              return { id, session: await login(id) };
            };
            const fails = (work: Promise<unknown>, code: string, field?: string) =>
              assert.rejects(
                work,
                (error: unknown) =>
                  error instanceof AuthError &&
                  error.code === code &&
                  (field === undefined || error.field === field),
              );
            const audit = (entityId: string, action: string) =>
              tx.auditEvent.findMany({ where: { entityId, action } });

            const branch = (
              await tx.branch.create({
                data: { code: `AN-${run}`, name: 'Announcement branch' },
                select: { id: true },
              })
            ).id;
            const editor = await actor(['MANAGE_WEBSITE_CONTENT']);
            const nobody = await actor(['VIEW_EMPLOYEES']);
            const branchOnly = await actor(['MANAGE_WEBSITE_CONTENT'], branch);
            const customer = await login(await principal('CUSTOMER'));
            const draft = (
              patch: Partial<WebsiteAnnouncementInput> = {},
            ): WebsiteAnnouncementInput => ({
              textVi: 'Mở cửa mỗi ngày',
              textEn: null,
              linkUrl: null,
              linkLabelVi: null,
              linkLabelEn: null,
              isEnabled: true,
              ...patch,
            });
            const ids = async () =>
              (await announcements.list(editor.session)).items.map((item) => item.id);

            // Permission: MANAGE_WEBSITE_CONTENT, GLOBAL only. Nobody else, no branch scope, no customer, no anonymous.
            for (const session of [nobody.session, branchOnly.session, customer, undefined]) {
              await fails(
                announcements.list(session),
                session === undefined ? 'AUTHENTICATION_REQUIRED' : 'FORBIDDEN',
              );
              await fails(
                announcements.create(session, draft()),
                session === undefined ? 'AUTHENTICATION_REQUIRED' : 'FORBIDDEN',
              );
            }
            assert.equal(await tx.websiteAnnouncement.count(), 0);

            // The bar is OFF until the Owner switches it on; the public list is empty even with enabled messages.
            const first = await announcements.create(
              editor.session,
              draft({ textEn: 'Open daily' }),
            );
            assert.equal(first.position, 1);
            assert.equal(first.rowVersion, 1);
            const empty = await announcements.list(editor.session);
            assert.equal(empty.settings.enabled, false, 'created OFF by the migration');
            assert.equal(empty.settings.intervalSeconds, 6);
            assert.deepEqual((await site.announcements('vi')).items, []);
            assert.equal((await audit(first.id, 'ANNOUNCEMENT_CREATED')).length, 1);

            // Order: new messages go to the end; reorder rewrites the whole order in one call; a stale list is CONFLICT.
            const second = await announcements.create(
              editor.session,
              draft({
                textVi: 'Giảm 10% hôm nay',
                textEn: 'Ten percent off today',
                linkUrl: '/{locale}/products',
                linkLabelVi: 'Xem ngay',
                linkLabelEn: 'See now',
              }),
            );
            const third = await announcements.create(
              editor.session,
              draft({ textVi: 'Tắt', isEnabled: false }),
            );
            const fourth = await announcements.create(
              editor.session,
              draft({
                textVi: null,
                textEn: 'English only',
                linkUrl: 'https://example.com/x',
                linkLabelEn: 'Go',
              }),
            );
            assert.deepEqual(await ids(), [first.id, second.id, third.id, fourth.id]);
            assert.deepEqual(
              (await announcements.list(editor.session)).items.map((item) => item.position),
              [1, 2, 3, 4],
            );
            await fails(
              announcements.reorder(editor.session, { orderedIds: [second.id, first.id] }),
              'CONFLICT',
            );
            await fails(
              announcements.reorder(editor.session, {
                orderedIds: [second.id, first.id, third.id, randomUUID()],
              }),
              'CONFLICT',
            );
            await fails(
              announcements.reorder(editor.session, {
                orderedIds: [second.id, second.id, third.id, fourth.id],
              }),
              'VALIDATION_FAILED',
              'orderedIds',
            );
            const reordered = await announcements.reorder(editor.session, {
              orderedIds: [second.id, first.id, fourth.id, third.id],
            });
            assert.deepEqual(
              reordered.items.map((item) => item.id),
              [second.id, first.id, fourth.id, third.id],
            );
            assert.equal((await audit(second.id, 'ANNOUNCEMENTS_REORDERED')).length, 1);
            // The same order again changes nothing and writes no second event.
            await announcements.reorder(editor.session, {
              orderedIds: [second.id, first.id, fourth.id, third.id],
            });
            assert.equal((await audit(second.id, 'ANNOUNCEMENTS_REORDERED')).length, 1);

            // Settings: versioned, 3..30 seconds, written to the audit log.
            const before = reordered.settings;
            await fails(
              announcements.settings(editor.session, {
                expectedVersion: before.rowVersion,
                enabled: true,
                intervalSeconds: 2,
              }),
              'VALIDATION_FAILED',
              'intervalSeconds',
            );
            await fails(
              announcements.settings(editor.session, {
                expectedVersion: before.rowVersion + 5,
                enabled: true,
                intervalSeconds: 8,
              }),
              'CONFLICT',
            );
            const on = await announcements.settings(editor.session, {
              expectedVersion: before.rowVersion,
              enabled: true,
              intervalSeconds: 8,
            });
            assert.equal(on.settings.enabled, true);
            assert.equal(on.settings.intervalSeconds, 8);
            assert.equal(on.settings.rowVersion, before.rowVersion + 1);
            assert.equal((await audit('1', 'ANNOUNCEMENT_SETTINGS_UPDATED')).length, 1);
            await fails(
              announcements.settings(editor.session, {
                expectedVersion: before.rowVersion,
                enabled: false,
                intervalSeconds: 8,
              }),
              'CONFLICT',
            );

            // Public: enabled messages only, saved order, the visitor's language wins and the other fills in, `{locale}` resolved, a link only with its label.
            const vi = await site.announcements('vi');
            assert.equal(vi.intervalSeconds, 8);
            assert.deepEqual(vi.items, [
              {
                id: second.id,
                text: 'Giảm 10% hôm nay',
                linkLabel: 'Xem ngay',
                linkUrl: '/vi/products',
              },
              { id: first.id, text: 'Mở cửa mỗi ngày', linkLabel: null, linkUrl: null },
              {
                id: fourth.id,
                text: 'English only',
                linkLabel: 'Go',
                linkUrl: 'https://example.com/x',
              },
            ]);
            const en = await site.announcements('en');
            assert.deepEqual(en.items, [
              {
                id: second.id,
                text: 'Ten percent off today',
                linkLabel: 'See now',
                linkUrl: '/en/products',
              },
              { id: first.id, text: 'Open daily', linkLabel: null, linkUrl: null },
              {
                id: fourth.id,
                text: 'English only',
                linkLabel: 'Go',
                linkUrl: 'https://example.com/x',
              },
            ]);

            // Enabled / disabled: versioned, audited, a no-op writes nothing; a disabled message leaves the public list.
            const hidden = await announcements.setEnabled(editor.session, first.id, {
              expectedVersion: first.rowVersion,
              isEnabled: false,
            });
            assert.equal(hidden.isEnabled, false);
            assert.equal(hidden.rowVersion, first.rowVersion + 1);
            assert.equal((await audit(first.id, 'ANNOUNCEMENT_DISABLED')).length, 1);
            assert.deepEqual(
              (await site.announcements('vi')).items.map((item) => item.id),
              [second.id, fourth.id],
            );
            await fails(
              announcements.setEnabled(editor.session, first.id, {
                expectedVersion: first.rowVersion,
                isEnabled: true,
              }),
              'CONFLICT',
            );
            const same = await announcements.setEnabled(editor.session, first.id, {
              expectedVersion: hidden.rowVersion,
              isEnabled: false,
            });
            assert.equal(same.rowVersion, hidden.rowVersion, 'no change, no new version');
            const shown = await announcements.setEnabled(editor.session, first.id, {
              expectedVersion: hidden.rowVersion,
              isEnabled: true,
            });
            assert.equal((await audit(first.id, 'ANNOUNCEMENT_ENABLED')).length, 1);

            // Update: versioned, validated (unsafe addresses refused), audited with before and after.
            await fails(
              announcements.update(editor.session, first.id, {
                ...draft({ linkUrl: 'javascript:alert(1)', linkLabelVi: 'Xem' }),
                expectedVersion: shown.rowVersion,
              }),
              'VALIDATION_FAILED',
              'linkUrl',
            );
            await fails(
              announcements.update(editor.session, first.id, {
                ...draft({ textVi: '<b>x</b>' }),
                expectedVersion: shown.rowVersion,
              }),
              'VALIDATION_FAILED',
              'textVi',
            );
            await fails(
              announcements.update(editor.session, first.id, {
                ...draft(),
                expectedVersion: 0,
              }),
              'VALIDATION_FAILED',
              'expectedVersion',
            );
            const edited = await announcements.update(editor.session, first.id, {
              ...draft({
                textVi: 'Mở cửa 9h–21h',
                linkUrl: '/vi/services',
                linkLabelVi: 'Dịch vụ',
              }),
              expectedVersion: shown.rowVersion,
            });
            assert.equal(edited.textVi, 'Mở cửa 9h–21h');
            assert.equal(edited.rowVersion, shown.rowVersion + 1);
            assert.equal(edited.position, 2, 'an edit never moves a message');
            await fails(
              announcements.update(editor.session, first.id, {
                ...draft(),
                expectedVersion: shown.rowVersion,
              }),
              'CONFLICT',
            );
            await fails(
              announcements.update(editor.session, randomUUID(), {
                ...draft(),
                expectedVersion: 1,
              }),
              'NOT_FOUND',
            );
            assert.equal((await audit(first.id, 'ANNOUNCEMENT_UPDATED')).length, 1);

            // The database refuses what the API would (belt and braces): bad scheme, a link without a label, no words at all.
            const rawInsert = (patch: Record<string, unknown>) =>
              isolatedRaw(tx, {
                sortOrder: 99,
                textVi: 'x',
                createdByUserId: editor.id,
                updatedByUserId: editor.id,
                ...patch,
              });
            await assert.rejects(rawInsert({ linkUrl: 'javascript:alert(1)', linkLabelVi: 'x' }));
            await assert.rejects(rawInsert({ linkUrl: '/vi/products' }));
            await assert.rejects(rawInsert({ linkLabelVi: 'x' }));
            await assert.rejects(rawInsert({ textVi: null }));
            await assert.rejects(rawInsert({ textVi: 'x'.repeat(81) }));

            // Delete: a real delete, the order closes up, the audit event keeps what was removed; unknown id is NOT_FOUND.
            await announcements.remove(editor.session, third.id);
            assert.deepEqual(await ids(), [second.id, first.id, fourth.id]);
            assert.deepEqual(
              (
                await tx.websiteAnnouncement.findMany({
                  orderBy: { sortOrder: 'asc' },
                  select: { sortOrder: true },
                })
              ).map((row) => row.sortOrder),
              [0, 1, 2],
            );
            const [removed] = await audit(third.id, 'ANNOUNCEMENT_DELETED');
            assert.ok(removed);
            await fails(announcements.remove(editor.session, third.id), 'NOT_FOUND');

            // The limit of 20: the 21st is refused (ANNOUNCEMENT_LIMIT), nothing is created.
            for (let index = 0; index < 17; index += 1) {
              await announcements.create(editor.session, draft({ textVi: `Tin ${index}` }));
            }
            assert.equal(await tx.websiteAnnouncement.count(), 20);
            await fails(announcements.create(editor.session, draft()), 'ANNOUNCEMENT_LIMIT');
            assert.equal(await tx.websiteAnnouncement.count(), 20);

            // Bar OFF again: nothing is public, whatever is enabled.
            const off = await announcements.settings(editor.session, {
              expectedVersion: on.settings.rowVersion,
              enabled: false,
              intervalSeconds: 8,
            });
            assert.equal(off.settings.enabled, false);
            assert.deepEqual((await site.announcements('vi')).items, []);

            await tx.$executeRaw`SET CONSTRAINTS ALL IMMEDIATE`;
            throw rollback;
          },
          { timeout: 240_000 },
        ),
        (error: unknown) => error === rollback,
      );
      assert.equal(await database.websiteAnnouncement.count(), itemCount);
      const settingsAfter = await database.websiteAnnouncementSettings.findUnique({
        where: { id: 1 },
      });
      assert.deepEqual(settingsAfter, settingsBefore, 'the settings row is untouched');
      assert.equal(await database.user.count({ where: { id: { in: userIds } } }), 0);
    } finally {
      await database.$disconnect();
    }
  },
);

/** A raw INSERT that the CHECK constraints must refuse, in its own savepoint so the test transaction survives. */
async function isolatedRaw(tx: Prisma.TransactionClient, data: Record<string, unknown>) {
  await tx.$executeRawUnsafe('SAVEPOINT raw_insert');
  try {
    await tx.websiteAnnouncement.create({
      data: data as Prisma.WebsiteAnnouncementUncheckedCreateInput,
    });
    await tx.$executeRawUnsafe('RELEASE SAVEPOINT raw_insert');
  } catch (error) {
    await tx.$executeRawUnsafe('ROLLBACK TO SAVEPOINT raw_insert');
    throw error;
  }
}
