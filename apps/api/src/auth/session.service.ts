import type { Prisma } from '@lucy-spa/database';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../platform/prisma.service.js';
import { API_ENVIRONMENT, type ApiEnvironment } from '../platform/tokens.js';
import { takeExclusiveAuthGraphLock, takeSharedAuthGraphLock } from './auth-store.js';
import { AuthError } from './auth.error.js';
import { capabilityDigest, constantTimeEqual, generateCapability } from './crypto.js';
import {
  activityWriteDue,
  authorizationChanged,
  endedAuthenticatedSession,
  hasActiveCredential,
  idleTtlFor,
  sessionPrincipal,
  sessionSelect,
  type SessionPrincipal,
  type SessionRecord,
} from './session.policy.js';

export interface IssuedSession {
  readonly token: string;
  readonly session: SessionPrincipal;
}

/** Evidence comes from a completed server-side password verification, never a DTO. */
export interface CredentialEvidence {
  readonly userId: string;
  readonly passwordHash: string;
  readonly credentialVersion: number;
  readonly authzVersion: number;
}

interface RotationOptions {
  readonly reauthenticated: boolean;
  /** A sign-in the visitor asked to remember ("Ghi nhớ đăng nhập"): the remember policy's lifetimes. Ignored by a reauthentication, which keeps the session's own. */
  readonly remember?: boolean;
  readonly requestId?: string;
}

@Injectable()
export class SessionService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(API_ENVIRONMENT) private readonly environment: ApiEnvironment,
  ) {}

  /** Future flows compose credential changes, session writes and audit in this transaction. */
  async withTransaction<T>(
    work: (transaction: Prisma.TransactionClient) => Promise<T>,
    options?: { timeoutMs?: number },
  ): Promise<T> {
    return this.prisma.client.$transaction(
      async (transaction) => {
        await takeSharedAuthGraphLock(transaction);
        return work(transaction);
      },
      // Prisma's own default (5 s) stays unless a long batch command (the Excel import) asks for more.
      options?.timeoutMs === undefined ? undefined : { timeout: options.timeoutMs, maxWait: 5_000 },
    );
  }

  /**
   * Phase 8 (P8-T1): the frame of every report. One snapshot (REPEATABLE READ) so the parts of a report always add up to its total
   * even while payments arrive, READ ONLY so the database itself refuses any write, and a statement timeout so a slow query can
   * never hold a connection. The shared graph lock is the only lock taken (an advisory lock, allowed in a read-only transaction).
   * `SET TRANSACTION` must be the first statement, so nothing runs before it.
   */
  async withReadOnlyTransaction<T>(
    work: (transaction: Prisma.TransactionClient) => Promise<T>,
    options: { statementTimeoutMs: number },
  ): Promise<T> {
    return this.prisma.client.$transaction(
      async (transaction) => {
        await transaction.$executeRawUnsafe(
          'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY',
        );
        await transaction.$executeRawUnsafe(
          `SET LOCAL statement_timeout = ${Math.trunc(options.statementTimeoutMs)}`,
        );
        // A report is short and its row estimates are rough (CTEs): the planner then believes it is huge and JIT-compiles it for
        // two seconds. Measured on the load fixture (docs/PHASE8_P8_3_REVENUE.md): off is 2-3 times faster.
        await transaction.$executeRawUnsafe('SET LOCAL jit = off');
        // Sorts and hashes of a report stay in memory (the default 4 MB spills to disk); per node, and a report runs alone in its transaction.
        await transaction.$executeRawUnsafe("SET LOCAL work_mem = '64MB'");
        await takeSharedAuthGraphLock(transaction);
        return work(transaction);
      },
      { timeout: options.statementTimeoutMs + 10_000, maxWait: 5_000 },
    );
  }

  /**
   * Security-graph writers (membership/scope changes): the exclusive graph lock is the
   * first statement, so no authentication mutation observes a partially applied graph.
   * Later shared-lock requests by this same transaction are granted by PostgreSQL.
   */
  async withExclusiveTransaction<T>(
    work: (transaction: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.client.$transaction(async (transaction) => {
      await takeExclusiveAuthGraphLock(transaction);
      return work(transaction);
    });
  }

  /** Read-only: context/background polling must never refresh idle activity. */
  async resolve(
    token: string | undefined,
    transaction?: Prisma.TransactionClient,
  ): Promise<SessionPrincipal | null> {
    const digest = token === undefined ? null : capabilityDigest(token);
    if (digest === null) return null;
    const client = transaction ?? this.prisma.client;
    const record = await client.session.findUnique({
      where: { tokenHash: new Uint8Array(digest) },
      select: sessionSelect,
    });
    return sessionPrincipal(record, new Date(), this.environment.auth);
  }

  /**
   * Read-only: whether this (no longer valid) token belonged to a live session that ended only
   * because the person's permissions changed. Used to give the 401 an AUTHORIZATION_CHANGED reason.
   */
  async authorizationChanged(
    token: string | undefined,
    transaction?: Prisma.TransactionClient,
  ): Promise<boolean> {
    const digest = token === undefined ? null : capabilityDigest(token);
    if (digest === null) return false;
    const client = transaction ?? this.prisma.client;
    const record = await client.session.findUnique({
      where: { tokenHash: new Uint8Array(digest) },
      select: sessionSelect,
    });
    return authorizationChanged(record, new Date(), this.environment.auth);
  }

  /**
   * Read-only: for a token that no longer resolves, whether it was a signed-in session that ended
   * (`'AUTHORIZATION_CHANGED'` when only the permissions changed, else `'ENDED'`); `null` for an
   * anonymous, unknown or still valid token. Lets the CSRF guard answer 401 before the CSRF check.
   */
  async endedSession(token: string): Promise<'AUTHORIZATION_CHANGED' | 'ENDED' | null> {
    const digest = capabilityDigest(token);
    if (digest === null) return null;
    const record = await this.prisma.client.session.findUnique({
      where: { tokenHash: new Uint8Array(digest) },
      select: sessionSelect,
    });
    const now = new Date();
    if (authorizationChanged(record, now, this.environment.auth)) return 'AUTHORIZATION_CHANGED';
    return endedAuthenticatedSession(record, now, this.environment.auth) ? 'ENDED' : null;
  }

  /** Caller must take the shared graph lock before any throttle/identity locks. */
  async createAnonymous(transaction?: Prisma.TransactionClient): Promise<IssuedSession> {
    if (!transaction) return this.withTransaction((tx) => this.createAnonymous(tx));
    await takeSharedAuthGraphLock(transaction);
    const now = await this.now(transaction);
    return this.insert(transaction, now, {
      kind: 'ANONYMOUS',
      userId: null,
      credentialVersion: null,
      authzVersion: null,
      absoluteExpiresAt: new Date(
        now.getTime() + this.environment.auth.anonymousTtlSeconds * 1_000,
      ),
      reauthenticatedAt: null,
      remembered: false,
    });
  }

  /**
   * Recheck authority under locks in the caller's mutation transaction. Do not
   * substitute an earlier resolve() result for transaction-time authorization.
   * Call before taking challenge/delivery/session locks in a future flow.
   */
  async resolveForMutation(
    token: string,
    transaction: Prisma.TransactionClient,
  ): Promise<SessionPrincipal | null> {
    await takeSharedAuthGraphLock(transaction);
    const digest = capabilityDigest(token);
    if (digest === null) return null;
    const hint = await transaction.session.findUnique({
      where: { tokenHash: new Uint8Array(digest) },
      select: { id: true, userId: true },
    });
    if (!hint) return null;
    await this.lockUsers(transaction, hint.userId === null ? [] : [hint.userId]);
    await this.lockSession(transaction, hint.id);
    const record = await transaction.session.findUnique({
      where: { id: hint.id },
      select: sessionSelect,
    });
    return sessionPrincipal(record, await this.now(transaction), this.environment.auth);
  }

  /**
   * Session primitive, not a login flow. The caller verifies a password first;
   * every checked credential/version is revalidated while holding the User lock.
   * Rotation inserts a new row and revokes the old one without an overlap window.
   */
  async rotateAuthenticated(
    previousToken: string,
    evidence: CredentialEvidence,
    options: RotationOptions,
    transaction?: Prisma.TransactionClient,
  ): Promise<IssuedSession> {
    if (!transaction) {
      return this.withTransaction((tx) =>
        this.rotateAuthenticated(previousToken, evidence, options, tx),
      );
    }
    await takeSharedAuthGraphLock(transaction);
    const digest = capabilityDigest(previousToken);
    if (digest === null) throw new AuthError('AUTHENTICATION_REQUIRED');
    const hint = await transaction.session.findUnique({
      where: { tokenHash: new Uint8Array(digest) },
      select: { id: true, userId: true },
    });
    if (!hint) throw new AuthError('AUTHENTICATION_REQUIRED');
    await this.lockUsers(
      transaction,
      [evidence.userId, hint.userId].filter((id): id is string => id !== null),
    );
    await this.lockSession(transaction, hint.id);
    const now = await this.now(transaction);
    const previous = sessionPrincipal(
      await transaction.session.findUnique({
        where: { id: hint.id },
        select: sessionSelect,
      }),
      now,
      this.environment.auth,
    );
    const user = await transaction.user.findUnique({
      where: { id: evidence.userId },
      select: sessionSelect.user.select,
    });
    if (
      previous === null ||
      !hasActiveCredential(user) ||
      user?.passwordHash === null ||
      user === null ||
      !constantTimeEqual(Buffer.from(user.passwordHash), Buffer.from(evidence.passwordHash)) ||
      user.credentialVersion !== evidence.credentialVersion ||
      user.authzVersion !== evidence.authzVersion ||
      (previous.userId !== null && previous.userId !== evidence.userId) ||
      (options.reauthenticated && previous.kind !== 'AUTHENTICATED')
    ) {
      throw new AuthError('AUTHENTICATION_REQUIRED');
    }
    // A reauthentication keeps the session's own lifetimes (and its remembered flag); a sign-in takes the remember policy's only when asked, and only for a customer.
    const remembered = options.reauthenticated
      ? previous.remembered
      : options.remember === true && user.kind === 'CUSTOMER';
    const issued = await this.insert(transaction, now, {
      kind: 'AUTHENTICATED',
      userId: evidence.userId,
      credentialVersion: user.credentialVersion,
      authzVersion: user.authzVersion,
      // Reauthentication does not extend the original absolute login lifetime.
      absoluteExpiresAt: options.reauthenticated
        ? previous.absoluteExpiresAt
        : new Date(
            now.getTime() +
              (remembered
                ? this.environment.auth.rememberAbsoluteTtlSeconds
                : this.environment.auth.absoluteTtlSeconds) *
                1_000,
          ),
      reauthenticatedAt: options.reauthenticated ? now : null,
      remembered,
    });
    await transaction.session.update({
      where: { id: previous.id },
      data: { revokedAt: now },
      select: { id: true },
    });
    await transaction.auditEvent.create({
      data: {
        action: options.reauthenticated ? 'SESSION_REAUTHENTICATED' : 'SESSION_CREATED',
        actorKind: 'USER',
        actorUserId: evidence.userId,
        subjectUserId: evidence.userId,
        entityType: 'Session',
        entityId: issued.session.id,
        requestId: options.requestId ?? null,
        occurredAt: now,
        dataClassification: 'STANDARD',
        before: { previousSessionId: previous.id },
        after: {
          sessionId: issued.session.id,
          credentialVersion: user.credentialVersion,
          authzVersion: user.authzVersion,
        },
      },
      select: { id: true },
    });
    return issued;
  }

  /**
   * Self-service password change (Step 4) or verified email change (Step 5). The caller has,
   * in this transaction, proven the change (current password, or the new email's code),
   * applied it and revoked EVERY session of the user, including `previous`. This issues exactly one
   * replacement session for the device that made the change, at the new credential version,
   * so that device stays signed in while every other session stays invalid. A new token is
   * issued (never the old one); the absolute lifetime is not extended.
   */
  async continueAfterCredentialChange(
    transaction: Prisma.TransactionClient,
    previous: SessionPrincipal,
    requestId?: string,
    reason: 'PASSWORD_CHANGED' | 'EMAIL_CHANGED' = 'PASSWORD_CHANGED',
  ): Promise<IssuedSession> {
    if (previous.kind !== 'AUTHENTICATED' || previous.userId === null) {
      throw new AuthError('AUTHENTICATION_REQUIRED');
    }
    const now = await this.now(transaction);
    const user = await transaction.user.findUnique({
      where: { id: previous.userId },
      select: sessionSelect.user.select,
    });
    if (user === null || !hasActiveCredential(user) || now >= previous.absoluteExpiresAt) {
      throw new AuthError('AUTHENTICATION_REQUIRED');
    }
    const issued = await this.insert(transaction, now, {
      kind: 'AUTHENTICATED',
      userId: previous.userId,
      credentialVersion: user.credentialVersion,
      authzVersion: user.authzVersion,
      absoluteExpiresAt: previous.absoluteExpiresAt,
      // The current password was just proven.
      reauthenticatedAt: now,
      remembered: previous.remembered,
    });
    await transaction.auditEvent.create({
      data: {
        action: 'SESSION_CREATED',
        actorKind: 'USER',
        actorUserId: previous.userId,
        subjectUserId: previous.userId,
        entityType: 'Session',
        entityId: issued.session.id,
        requestId: requestId ?? null,
        occurredAt: now,
        dataClassification: 'STANDARD',
        before: { previousSessionId: previous.id },
        after: {
          sessionId: issued.session.id,
          credentialVersion: user.credentialVersion,
          authzVersion: user.authzVersion,
          reason,
        },
      },
      select: { id: true },
    });
    return issued;
  }

  /**
   * Records genuine user activity (see `session-activity.ts` for what counts). A lock-free
   * read decides whether a write is due (`activityWriteDue`: at most once per interval, never
   * for an expired, revoked or otherwise invalid session). Only then does `touch` revalidate
   * the session under locks and move `lastActivityAt`. Nothing here extends the absolute
   * expiry.
   */
  async recordActivity(
    token: string,
    transaction?: Prisma.TransactionClient,
  ): Promise<'written' | 'not-due' | 'invalid'> {
    const principal = await this.resolve(token, transaction);
    if (principal === null || principal.kind !== 'AUTHENTICATED') return 'invalid';
    if (!activityWriteDue(principal, new Date(), this.environment.auth)) return 'not-due';
    return (await this.touch(token, transaction)) ? 'written' : 'invalid';
  }

  /** Foreground activity only; called through `recordActivity` for genuine user activity. */
  async touch(token: string, transaction?: Prisma.TransactionClient): Promise<boolean> {
    if (!transaction) return this.withTransaction((tx) => this.touch(token, tx));
    const principal = await this.resolveForMutation(token, transaction);
    if (principal === null || principal.kind !== 'AUTHENTICATED') return false;
    const now = await this.now(transaction);
    if (
      now >= principal.absoluteExpiresAt ||
      principal.lastActivityAt.getTime() + idleTtlFor(principal, this.environment.auth) * 1_000 <=
        now.getTime()
    ) {
      return false;
    }
    await transaction.session.update({
      where: { id: principal.id },
      data: { lastActivityAt: now },
      select: { id: true },
    });
    return true;
  }

  /**
   * How long the browser should keep the session cookie of this (new) token: the session's remaining absolute lifetime when it was remembered ("Ghi nhớ đăng nhập"),
   * nothing (a browser-session cookie, as before) for every other session. Read-only; the cookie never outlives the row.
   */
  async cookieLifetimeSeconds(token: string): Promise<number | undefined> {
    const principal = await this.resolve(token);
    if (principal === null || !principal.remembered) return undefined;
    const seconds = Math.floor((principal.absoluteExpiresAt.getTime() - Date.now()) / 1_000);
    return seconds > 0 ? seconds : undefined;
  }

  /** Revocation primitive; no logout endpoint or logout flow is introduced here. */
  async revoke(
    token: string,
    requestId?: string,
    transaction?: Prisma.TransactionClient,
  ): Promise<boolean> {
    if (!transaction) return this.withTransaction((tx) => this.revoke(token, requestId, tx));
    const principal = await this.resolveForMutation(token, transaction);
    if (principal === null) return false;
    const now = await this.now(transaction);
    await transaction.session.update({
      where: { id: principal.id },
      data: { revokedAt: now },
      select: { id: true },
    });
    if (principal.kind === 'AUTHENTICATED') {
      await transaction.auditEvent.create({
        data: {
          action: 'SESSIONS_REVOKED',
          actorKind: 'USER',
          actorUserId: principal.userId,
          subjectUserId: principal.userId,
          entityType: 'Session',
          entityId: principal.id,
          requestId: requestId ?? null,
          occurredAt: now,
          dataClassification: 'STANDARD',
          after: { revokedSessionId: principal.id },
        },
        select: { id: true },
      });
    }
    return true;
  }

  private async insert(
    transaction: Prisma.TransactionClient,
    now: Date,
    authority: Pick<
      SessionRecord,
      | 'kind'
      | 'userId'
      | 'credentialVersion'
      | 'authzVersion'
      | 'absoluteExpiresAt'
      | 'reauthenticatedAt'
      | 'remembered'
    >,
  ): Promise<IssuedSession> {
    const token = generateCapability();
    const digest = capabilityDigest(token);
    if (digest === null) throw new Error('Capability generation failed.');
    const record = await transaction.session.create({
      data: {
        ...authority,
        tokenHash: new Uint8Array(digest),
        csrfKeyVersion: this.environment.auth.csrfActiveVersion,
        createdAt: now,
        lastActivityAt: now,
      },
      select: sessionSelect,
    });
    const session = sessionPrincipal(record, now, this.environment.auth);
    if (session === null) throw new Error('Invalid session authority.');
    return { token, session };
  }

  private async now(transaction: Prisma.TransactionClient): Promise<Date> {
    const rows = await transaction.$queryRaw<{ now: Date }[]>`
      SELECT clock_timestamp() AS now
    `;
    const now = rows[0]?.now;
    if (!(now instanceof Date) || !Number.isFinite(now.getTime())) {
      throw new Error('Database clock unavailable.');
    }
    return now;
  }

  private async lockUsers(transaction: Prisma.TransactionClient, ids: string[]): Promise<void> {
    for (const id of [...new Set(ids)].sort()) {
      await transaction.$queryRaw`SELECT id FROM users WHERE id = ${id}::uuid FOR UPDATE`;
    }
  }

  private async lockSession(transaction: Prisma.TransactionClient, id: string): Promise<void> {
    await transaction.$queryRaw`SELECT id FROM sessions WHERE id = ${id}::uuid FOR UPDATE`;
  }
}
