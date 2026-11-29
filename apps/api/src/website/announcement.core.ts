import {
  ANNOUNCEMENT_LIMITS,
  type PublicAnnouncement,
  type PublicAnnouncementsResponse,
  type WebsiteAnnouncementEnabledRequest,
  type WebsiteAnnouncementInput,
  type WebsiteAnnouncementListResponse,
  type WebsiteAnnouncementReorderRequest,
  type WebsiteAnnouncementResponse,
  type WebsiteAnnouncementSettings,
  type WebsiteAnnouncementSettingsRequest,
  type WebsiteAnnouncementUpdateRequest,
} from '@lucy-spa/contracts';
import type { Prisma } from '@lucy-spa/database';
import { AuthError } from '../auth/auth.error.js';
import { appendAdminAudit, type AdminContext } from '../authorization/admin-command.js';
import { requireWebsiteContent } from './media.core.js';
import { pick, textField, UUID, validPopupUrl, type PublicLocale } from './popup.core.js';

/**
 * The announcement bar above the customer header (Owner, 2026-10-21). `MANAGE_WEBSITE_CONTENT` is GLOBAL_ONLY, decided inside every command. A message is
 * marketing content, not history: a real delete is allowed at any time and the audit event keeps what was removed. The order is dense (`sortOrder` 0..n-1) and
 * rewritten in one transaction. The text is PLAIN text (no markup of any kind) and the link is the website's one link rule (an internal path or an https URL).
 */

/** One fixed key serializes every announcement command (order and count depend on the whole set). Always taken FIRST, before any row lock. */
export const ANNOUNCEMENT_LOCK = 4_120_016_503n;
const MAX_VERSION = 2_147_483_647;

interface AnnouncementFields {
  textVi: string | null;
  textEn: string | null;
  linkUrl: string | null;
  linkLabelVi: string | null;
  linkLabelEn: string | null;
  isEnabled: boolean;
}

/** Plain text only: a `<` or `>` has no place in a one-line message, so markup is refused instead of being escaped later. */
function plain(value: unknown, field: string, max: number): string | null {
  const text = textField(value, field, max);
  if (text !== null && /[<>]/.test(text)) throw new AuthError('VALIDATION_FAILED', field);
  return text;
}

/** Everything the DB would refuse, refused first with a field name the form can show. */
export function parseAnnouncementFields(input: WebsiteAnnouncementInput): AnnouncementFields {
  const { text, linkLabel, linkUrl } = ANNOUNCEMENT_LIMITS;
  if (typeof input.isEnabled !== 'boolean') throw new AuthError('VALIDATION_FAILED', 'isEnabled');
  const fields: AnnouncementFields = {
    textVi: plain(input.textVi, 'textVi', text),
    textEn: plain(input.textEn, 'textEn', text),
    linkUrl: null,
    linkLabelVi: plain(input.linkLabelVi, 'linkLabelVi', linkLabel),
    linkLabelEn: plain(input.linkLabelEn, 'linkLabelEn', linkLabel),
    isEnabled: input.isEnabled,
  };
  if (fields.textVi === null && fields.textEn === null) {
    throw new AuthError('VALIDATION_FAILED', 'text');
  }
  if (input.linkUrl !== null && input.linkUrl !== undefined) {
    if (typeof input.linkUrl !== 'string') throw new AuthError('VALIDATION_FAILED', 'linkUrl');
    const url = input.linkUrl.trim();
    if (url !== '') {
      if (url.length > linkUrl || !validPopupUrl(url)) {
        throw new AuthError('VALIDATION_FAILED', 'linkUrl');
      }
      fields.linkUrl = url;
    }
  }
  const hasLabel = fields.linkLabelVi !== null || fields.linkLabelEn !== null;
  if (fields.linkUrl !== null && !hasLabel) throw new AuthError('VALIDATION_FAILED', 'linkLabel');
  if (fields.linkUrl === null && hasLabel) throw new AuthError('VALIDATION_FAILED', 'linkUrl');
  return fields;
}

/** The seconds between two messages: a whole number the form and the database agree on. */
export function parseInterval(value: unknown): number {
  const { intervalMin, intervalMax } = ANNOUNCEMENT_LIMITS;
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < intervalMin ||
    value > intervalMax
  ) {
    throw new AuthError('VALIDATION_FAILED', 'intervalSeconds');
  }
  return value;
}

const selectAnnouncement = {
  id: true,
  textVi: true,
  textEn: true,
  linkUrl: true,
  linkLabelVi: true,
  linkLabelEn: true,
  sortOrder: true,
  isEnabled: true,
  rowVersion: true,
  createdAt: true,
  updatedAt: true,
} as const;

type AnnouncementRow = Prisma.WebsiteAnnouncementGetPayload<{
  select: typeof selectAnnouncement;
}>;

function response(row: AnnouncementRow): WebsiteAnnouncementResponse {
  return {
    id: row.id,
    textVi: row.textVi,
    textEn: row.textEn,
    linkUrl: row.linkUrl,
    linkLabelVi: row.linkLabelVi,
    linkLabelEn: row.linkLabelEn,
    isEnabled: row.isEnabled,
    position: row.sortOrder + 1,
    rowVersion: row.rowVersion,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** What an audit event records: the content and the order, nothing else. */
function summary(fields: AnnouncementFields, position?: number): Prisma.InputJsonObject {
  return {
    textVi: fields.textVi,
    textEn: fields.textEn,
    linkUrl: fields.linkUrl,
    linkLabelVi: fields.linkLabelVi,
    linkLabelEn: fields.linkLabelEn,
    isEnabled: fields.isEnabled,
    ...(position === undefined ? {} : { position }),
  };
}

const fieldsOf = (row: AnnouncementRow): AnnouncementFields => ({
  textVi: row.textVi,
  textEn: row.textEn,
  linkUrl: row.linkUrl,
  linkLabelVi: row.linkLabelVi,
  linkLabelEn: row.linkLabelEn,
  isEnabled: row.isEnabled,
});

export async function lockAnnouncements(tx: Prisma.TransactionClient): Promise<void> {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(${ANNOUNCEMENT_LOCK}::bigint)::text`;
}

const orderedRows = (tx: Prisma.TransactionClient) =>
  tx.websiteAnnouncement.findMany({
    select: selectAnnouncement,
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  });

/** The settings row (created OFF by the migration); a database that somehow lacks it answers with the defaults and creates it on the first save. */
async function readSettings(tx: Prisma.TransactionClient): Promise<WebsiteAnnouncementSettings> {
  const row = await tx.websiteAnnouncementSettings.findUnique({ where: { id: 1 } });
  return {
    enabled: row?.enabled ?? false,
    intervalSeconds: row?.intervalSeconds ?? ANNOUNCEMENT_LIMITS.intervalDefault,
    rowVersion: row?.rowVersion ?? 1,
  };
}

async function listResponse(context: AdminContext): Promise<WebsiteAnnouncementListResponse> {
  const rows = await orderedRows(context.tx);
  return {
    settings: await readSettings(context.tx),
    items: rows.map(response),
    maxItems: ANNOUNCEMENT_LIMITS.maxItems,
  };
}

export async function listAnnouncements(
  context: AdminContext,
): Promise<WebsiteAnnouncementListResponse> {
  requireWebsiteContent(context);
  return listResponse(context);
}

export async function getAnnouncement(
  context: AdminContext,
  id: string,
): Promise<WebsiteAnnouncementResponse> {
  requireWebsiteContent(context);
  const row = await context.tx.websiteAnnouncement.findUnique({
    where: { id },
    select: selectAnnouncement,
  });
  if (!row) throw new AuthError('NOT_FOUND');
  return response(row);
}

export async function createAnnouncement(
  context: AdminContext,
  input: WebsiteAnnouncementInput,
): Promise<WebsiteAnnouncementResponse> {
  requireWebsiteContent(context);
  const fields = parseAnnouncementFields(input);
  await lockAnnouncements(context.tx);
  const count = await context.tx.websiteAnnouncement.count();
  if (count >= ANNOUNCEMENT_LIMITS.maxItems) throw new AuthError('ANNOUNCEMENT_LIMIT');
  const last = await context.tx.websiteAnnouncement.aggregate({ _max: { sortOrder: true } });
  const sortOrder = (last._max.sortOrder ?? -1) + 1;
  const created = await context.tx.websiteAnnouncement.create({
    data: {
      ...fields,
      sortOrder,
      createdByUserId: context.actor.userId,
      updatedByUserId: context.actor.userId,
    },
    select: selectAnnouncement,
  });
  await appendAdminAudit(context, {
    action: 'ANNOUNCEMENT_CREATED',
    entityType: 'WebsiteAnnouncement',
    entityId: created.id,
    after: summary(fields, sortOrder + 1),
  });
  return response(created);
}

async function lockRow(context: AdminContext, id: string, expectedVersion: unknown) {
  if (
    typeof expectedVersion !== 'number' ||
    !Number.isSafeInteger(expectedVersion) ||
    expectedVersion < 1 ||
    expectedVersion > MAX_VERSION
  ) {
    throw new AuthError('VALIDATION_FAILED', 'expectedVersion');
  }
  const [locked] = await context.tx.$queryRaw<{ row_version: number }[]>`
    SELECT row_version FROM website_announcements WHERE id = ${id}::uuid FOR UPDATE`;
  if (!locked) throw new AuthError('NOT_FOUND');
  if (locked.row_version !== expectedVersion) throw new AuthError('CONFLICT');
  return context.tx.websiteAnnouncement.findUniqueOrThrow({
    where: { id },
    select: selectAnnouncement,
  });
}

export async function updateAnnouncement(
  context: AdminContext,
  id: string,
  request: WebsiteAnnouncementUpdateRequest,
): Promise<WebsiteAnnouncementResponse> {
  requireWebsiteContent(context);
  const fields = parseAnnouncementFields(request);
  await lockAnnouncements(context.tx);
  const before = await lockRow(context, id, request.expectedVersion);
  const updated = await context.tx.websiteAnnouncement.update({
    where: { id },
    data: { ...fields, updatedByUserId: context.actor.userId, rowVersion: { increment: 1 } },
    select: selectAnnouncement,
  });
  await appendAdminAudit(context, {
    action: 'ANNOUNCEMENT_UPDATED',
    entityType: 'WebsiteAnnouncement',
    entityId: id,
    before: summary(fieldsOf(before), before.sortOrder + 1),
    after: summary(fields, before.sortOrder + 1),
  });
  return response(updated);
}

export async function setAnnouncementEnabled(
  context: AdminContext,
  id: string,
  request: WebsiteAnnouncementEnabledRequest,
): Promise<WebsiteAnnouncementResponse> {
  requireWebsiteContent(context);
  if (typeof request.isEnabled !== 'boolean') throw new AuthError('VALIDATION_FAILED', 'isEnabled');
  await lockAnnouncements(context.tx);
  const before = await lockRow(context, id, request.expectedVersion);
  if (before.isEnabled === request.isEnabled) return response(before);
  const updated = await context.tx.websiteAnnouncement.update({
    where: { id },
    data: {
      isEnabled: request.isEnabled,
      updatedByUserId: context.actor.userId,
      rowVersion: { increment: 1 },
    },
    select: selectAnnouncement,
  });
  await appendAdminAudit(context, {
    action: request.isEnabled ? 'ANNOUNCEMENT_ENABLED' : 'ANNOUNCEMENT_DISABLED',
    entityType: 'WebsiteAnnouncement',
    entityId: id,
    before: { isEnabled: before.isEnabled },
    after: { isEnabled: request.isEnabled },
  });
  return response(updated);
}

/**
 * One call, one transaction: the whole bar in its new order. The list must be exactly the announcements that exist, so one added or deleted by someone
 * else meanwhile is a `CONFLICT` (reload and arrange again) instead of a silently wrong order.
 */
export async function reorderAnnouncements(
  context: AdminContext,
  request: WebsiteAnnouncementReorderRequest,
): Promise<WebsiteAnnouncementListResponse> {
  requireWebsiteContent(context);
  const requested = request.orderedIds;
  if (!Array.isArray(requested) || requested.length > ANNOUNCEMENT_LIMITS.maxItems) {
    throw new AuthError('VALIDATION_FAILED', 'orderedIds');
  }
  const orderedIds = requested.map((id) => {
    if (typeof id !== 'string' || !UUID.test(id)) {
      throw new AuthError('VALIDATION_FAILED', 'orderedIds');
    }
    return id.toLowerCase();
  });
  if (new Set(orderedIds).size !== orderedIds.length) {
    throw new AuthError('VALIDATION_FAILED', 'orderedIds');
  }
  await lockAnnouncements(context.tx);
  const current = await context.tx.websiteAnnouncement.findMany({
    select: { id: true, sortOrder: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  });
  const known = new Set(current.map((row) => row.id));
  if (current.length !== orderedIds.length || orderedIds.some((id) => !known.has(id))) {
    throw new AuthError('CONFLICT');
  }
  if (orderedIds.some((id, index) => current[index]?.id !== id)) {
    for (const [index, id] of orderedIds.entries()) {
      if (current[index]?.id === id && current[index].sortOrder === index) continue;
      await context.tx.websiteAnnouncement.update({
        where: { id },
        data: { sortOrder: index, updatedByUserId: context.actor.userId },
      });
    }
    await appendAdminAudit(context, {
      action: 'ANNOUNCEMENTS_REORDERED',
      entityType: 'WebsiteAnnouncement',
      entityId: orderedIds[0] ?? 'none',
      before: { orderedIds: current.map((row) => row.id) },
      after: { orderedIds },
    });
  }
  return listResponse(context);
}

/** A real delete, allowed at any time; the order closes up and the audit event keeps what was removed. */
export async function deleteAnnouncement(context: AdminContext, id: string): Promise<void> {
  requireWebsiteContent(context);
  await lockAnnouncements(context.tx);
  const [locked] = await context.tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM website_announcements WHERE id = ${id}::uuid FOR UPDATE`;
  if (!locked) throw new AuthError('NOT_FOUND');
  const before = await context.tx.websiteAnnouncement.findUniqueOrThrow({
    where: { id },
    select: selectAnnouncement,
  });
  await context.tx.websiteAnnouncement.delete({ where: { id } });
  const rest = await context.tx.websiteAnnouncement.findMany({
    select: { id: true, sortOrder: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  });
  for (const [index, row] of rest.entries()) {
    if (row.sortOrder !== index) {
      await context.tx.websiteAnnouncement.update({
        where: { id: row.id },
        data: { sortOrder: index },
      });
    }
  }
  await appendAdminAudit(context, {
    action: 'ANNOUNCEMENT_DELETED',
    entityType: 'WebsiteAnnouncement',
    entityId: id,
    before: summary(fieldsOf(before), before.sortOrder + 1),
  });
}

/** The whole bar on or off and the seconds between two messages, versioned like every other website setting. */
export async function updateAnnouncementSettings(
  context: AdminContext,
  request: WebsiteAnnouncementSettingsRequest,
): Promise<WebsiteAnnouncementListResponse> {
  requireWebsiteContent(context);
  if (typeof request.enabled !== 'boolean') throw new AuthError('VALIDATION_FAILED', 'enabled');
  const intervalSeconds = parseInterval(request.intervalSeconds);
  const expected = request.expectedVersion;
  if (!Number.isSafeInteger(expected) || expected < 1 || expected > MAX_VERSION) {
    throw new AuthError('VALIDATION_FAILED', 'expectedVersion');
  }
  await lockAnnouncements(context.tx);
  const [locked] = await context.tx.$queryRaw<{ row_version: number }[]>`
    SELECT row_version FROM website_announcement_settings WHERE id = 1 FOR UPDATE`;
  const before = await readSettings(context.tx);
  if (locked && locked.row_version !== expected) throw new AuthError('CONFLICT');
  if (!locked && expected !== 1) throw new AuthError('CONFLICT');
  if (before.enabled !== request.enabled || before.intervalSeconds !== intervalSeconds) {
    await context.tx.websiteAnnouncementSettings.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        enabled: request.enabled,
        intervalSeconds,
        updatedByUserId: context.actor.userId,
      },
      update: {
        enabled: request.enabled,
        intervalSeconds,
        updatedByUserId: context.actor.userId,
        rowVersion: { increment: 1 },
      },
    });
    await appendAdminAudit(context, {
      action: 'ANNOUNCEMENT_SETTINGS_UPDATED',
      entityType: 'WebsiteAnnouncementSettings',
      entityId: '1',
      before: { enabled: before.enabled, intervalSeconds: before.intervalSeconds },
      after: { enabled: request.enabled, intervalSeconds },
    });
  }
  return listResponse(context);
}

// -------------------------------------------------------------------------------------------- public

/**
 * The messages the customer site draws: nothing when the bar is switched off; otherwise the ENABLED announcements in the saved order, in the visitor's language
 * (the visitor's language wins, the other fills in), each with its link only when it has a label. A message without words in any language cannot exist (a database check).
 */
export async function publicAnnouncements(
  tx: Prisma.TransactionClient,
  locale: PublicLocale,
): Promise<PublicAnnouncementsResponse> {
  const settings = await readSettings(tx);
  if (!settings.enabled) return { intervalSeconds: settings.intervalSeconds, items: [] };
  const rows = await tx.websiteAnnouncement.findMany({
    where: { isEnabled: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    take: ANNOUNCEMENT_LIMITS.maxItems,
    select: selectAnnouncement,
  });
  const items: PublicAnnouncement[] = [];
  for (const row of rows) {
    const text = pick(row.textVi, row.textEn, locale);
    if (text === null) continue;
    const label = pick(row.linkLabelVi, row.linkLabelEn, locale);
    const url =
      row.linkUrl === null || label === null
        ? null
        : row.linkUrl.replace(/^\/\{locale\}(?=\/|$)/, `/${locale}`);
    items.push({
      id: row.id,
      text,
      linkLabel: url === null ? null : label,
      linkUrl: url,
    });
  }
  return { intervalSeconds: settings.intervalSeconds, items };
}
