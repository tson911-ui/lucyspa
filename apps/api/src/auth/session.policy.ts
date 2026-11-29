import type { Prisma } from '@lucy-spa/database';

export const sessionSelect = {
  id: true,
  kind: true,
  userId: true,
  credentialVersion: true,
  authzVersion: true,
  csrfKeyVersion: true,
  createdAt: true,
  lastActivityAt: true,
  absoluteExpiresAt: true,
  revokedAt: true,
  reauthenticatedAt: true,
  remembered: true,
  user: {
    select: {
      kind: true,
      status: true,
      passwordHash: true,
      emailVerifiedAt: true,
      credentialVersion: true,
      authzVersion: true,
    },
  },
} as const satisfies Prisma.SessionSelect;

export type SessionRecord = Prisma.SessionGetPayload<{ select: typeof sessionSelect }>;
export type SessionPrincipal = Omit<SessionRecord, 'revokedAt' | 'user'> & {
  readonly userKind: 'CUSTOMER' | 'EMPLOYEE' | 'OWNER' | null;
};

export interface SessionPolicy {
  readonly idleTtlSeconds: number;
  /** The idle lifetime of a remembered sign-in ("Ghi nhớ đăng nhập"); the session's own flag chooses between the two. */
  readonly rememberIdleTtlSeconds: number;
  readonly csrfKeys: ReadonlyMap<number, Uint8Array>;
}

/** The idle lifetime of one session: the ordinary one, or the remember policy's for a session whose row says it was remembered. */
export function idleTtlFor(
  session: { readonly remembered: boolean },
  policy: Pick<SessionPolicy, 'idleTtlSeconds' | 'rememberIdleTtlSeconds'>,
): number {
  return session.remembered ? policy.rememberIdleTtlSeconds : policy.idleTtlSeconds;
}

export function hasActiveCredential(user: SessionRecord['user']): boolean {
  return (
    user !== null &&
    user.status === 'ACTIVE' &&
    user.passwordHash !== null &&
    ((user.kind === 'CUSTOMER' && user.emailVerifiedAt !== null) ||
      user.kind === 'EMPLOYEE' ||
      user.kind === 'OWNER')
  );
}

/**
 * True when an otherwise live authenticated session was ended only because the user's
 * permissions changed (`invalidateAuthorization` bumps `authzVersion` and revokes the session).
 * Expired, idle, credential-changed or inactive sessions are not "permissions changed".
 */
export function authorizationChanged(
  record: SessionRecord | null,
  now: Date,
  policy: SessionPolicy,
): boolean {
  return (
    record !== null &&
    record.kind === 'AUTHENTICATED' &&
    record.userId !== null &&
    record.createdAt <= now &&
    record.absoluteExpiresAt > now &&
    policy.csrfKeys.has(record.csrfKeyVersion) &&
    hasActiveCredential(record.user) &&
    record.lastActivityAt.getTime() + idleTtlFor(record, policy) * 1_000 > now.getTime() &&
    record.credentialVersion === record.user?.credentialVersion &&
    record.authzVersion !== record.user?.authzVersion
  );
}

/**
 * True when the record is an AUTHENTICATED session (a person was signed in) that no longer
 * resolves: revoked, expired, idle, or ended by a credential/permission change. Anonymous and
 * unknown tokens are not "ended" (they keep the plain 403 path and a fresh context).
 */
export function endedAuthenticatedSession(
  record: SessionRecord | null,
  now: Date,
  policy: SessionPolicy,
): boolean {
  return (
    record !== null &&
    record.kind === 'AUTHENTICATED' &&
    record.userId !== null &&
    sessionPrincipal(record, now, policy) === null
  );
}

/** Returns only the minimum authority needed by guards; never a database record. */
export function sessionPrincipal(
  record: SessionRecord | null,
  now: Date,
  policy: SessionPolicy,
): SessionPrincipal | null {
  if (
    record === null ||
    record.revokedAt !== null ||
    record.createdAt > now ||
    record.lastActivityAt > now ||
    record.absoluteExpiresAt <= now ||
    !policy.csrfKeys.has(record.csrfKeyVersion)
  ) {
    return null;
  }
  if (record.kind === 'AUTHENTICATED') {
    if (
      !hasActiveCredential(record.user) ||
      record.userId === null ||
      record.lastActivityAt.getTime() + idleTtlFor(record, policy) * 1_000 <= now.getTime() ||
      record.credentialVersion !== record.user?.credentialVersion ||
      record.authzVersion !== record.user?.authzVersion
    ) {
      return null;
    }
  } else if (
    record.kind !== 'ANONYMOUS' ||
    record.userId !== null ||
    record.user !== null ||
    record.credentialVersion !== null ||
    record.authzVersion !== null ||
    record.reauthenticatedAt !== null
  ) {
    return null;
  }
  return {
    id: record.id,
    kind: record.kind,
    userId: record.userId,
    credentialVersion: record.credentialVersion,
    authzVersion: record.authzVersion,
    csrfKeyVersion: record.csrfKeyVersion,
    createdAt: record.createdAt,
    lastActivityAt: record.lastActivityAt,
    absoluteExpiresAt: record.absoluteExpiresAt,
    reauthenticatedAt: record.reauthenticatedAt,
    remembered: record.remembered,
    userKind: record.user?.kind ?? null,
  };
}

/**
 * Genuine user activity refreshes `lastActivityAt` at most once per this interval. It never
 * exceeds a tenth of the idle timeout, so coalesced writes can never expire an active user:
 * the recorded activity always lags real activity by less than the interval.
 */
export function activityWriteIntervalSeconds(policy: Pick<SessionPolicy, 'idleTtlSeconds'>) {
  return Math.max(1, Math.min(60, Math.floor(policy.idleTtlSeconds / 10)));
}

/**
 * Whether genuine activity on a valid principal should be written now. Only authenticated
 * sessions that are neither idle- nor absolute-expired qualify (activity never revives an
 * expired session), and only when the recorded activity is at least one interval old.
 * Writing only moves `lastActivityAt`; the absolute expiry is immutable (SQL enforces it).
 */
export function activityWriteDue(
  principal: SessionPrincipal,
  now: Date,
  policy: Pick<SessionPolicy, 'idleTtlSeconds' | 'rememberIdleTtlSeconds'>,
): boolean {
  if (principal.kind !== 'AUTHENTICATED' || now >= principal.absoluteExpiresAt) return false;
  const since = now.getTime() - principal.lastActivityAt.getTime();
  // The session's own idle lifetime (a remembered sign-in has the longer one); the write interval follows it.
  const idleTtlSeconds = idleTtlFor(principal, policy);
  return (
    since < idleTtlSeconds * 1_000 &&
    since >= activityWriteIntervalSeconds({ idleTtlSeconds }) * 1_000
  );
}

export function hasFreshReauthentication(
  principal: SessionPrincipal,
  now: Date,
  freshAuthSeconds: number,
): boolean {
  return (
    principal.kind === 'AUTHENTICATED' &&
    principal.reauthenticatedAt !== null &&
    principal.reauthenticatedAt <= now &&
    principal.reauthenticatedAt.getTime() + freshAuthSeconds * 1_000 > now.getTime()
  );
}
