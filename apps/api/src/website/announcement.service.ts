import type {
  WebsiteAnnouncementEnabledRequest,
  WebsiteAnnouncementInput,
  WebsiteAnnouncementListResponse,
  WebsiteAnnouncementReorderRequest,
  WebsiteAnnouncementResponse,
  WebsiteAnnouncementSettingsRequest,
  WebsiteAnnouncementUpdateRequest,
} from '@lucy-spa/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { AuthError } from '../auth/auth.error.js';
import { AuthThrottleService } from '../auth/auth-throttle.service.js';
import { SessionService } from '../auth/session.service.js';
import { runAdminCommand, type AdminContext } from '../authorization/admin-command.js';
import {
  createAnnouncement,
  deleteAnnouncement,
  getAnnouncement,
  listAnnouncements,
  reorderAnnouncements,
  setAnnouncementEnabled,
  updateAnnouncement,
  updateAnnouncementSettings,
} from './announcement.core.js';
import { UUID } from './popup.core.js';

/**
 * The announcement bar above the customer header: admin commands. Authority (`MANAGE_WEBSITE_CONTENT`, GLOBAL) is decided inside each transaction by the
 * core functions.
 */
@Injectable()
export class AnnouncementService {
  constructor(
    @Inject(SessionService)
    private readonly sessions: Pick<
      SessionService,
      'withTransaction' | 'withExclusiveTransaction' | 'resolveForMutation'
    >,
    @Inject(AuthThrottleService) private readonly throttle: Pick<AuthThrottleService, 'now'>,
  ) {}

  list(token: string | undefined): Promise<WebsiteAnnouncementListResponse> {
    return this.run(token, undefined, (context) => listAnnouncements(context));
  }

  get(token: string | undefined, id: string): Promise<WebsiteAnnouncementResponse> {
    return this.runOn(token, id, undefined, (context, rowId) => getAnnouncement(context, rowId));
  }

  create(
    token: string | undefined,
    body: WebsiteAnnouncementInput,
    requestId?: string,
  ): Promise<WebsiteAnnouncementResponse> {
    return this.run(token, requestId, (context) => createAnnouncement(context, body));
  }

  update(
    token: string | undefined,
    id: string,
    body: WebsiteAnnouncementUpdateRequest,
    requestId?: string,
  ): Promise<WebsiteAnnouncementResponse> {
    return this.runOn(token, id, requestId, (context, rowId) =>
      updateAnnouncement(context, rowId, body),
    );
  }

  setEnabled(
    token: string | undefined,
    id: string,
    body: WebsiteAnnouncementEnabledRequest,
    requestId?: string,
  ): Promise<WebsiteAnnouncementResponse> {
    return this.runOn(token, id, requestId, (context, rowId) =>
      setAnnouncementEnabled(context, rowId, body),
    );
  }

  reorder(
    token: string | undefined,
    body: WebsiteAnnouncementReorderRequest,
    requestId?: string,
  ): Promise<WebsiteAnnouncementListResponse> {
    return this.run(token, requestId, (context) => reorderAnnouncements(context, body));
  }

  settings(
    token: string | undefined,
    body: WebsiteAnnouncementSettingsRequest,
    requestId?: string,
  ): Promise<WebsiteAnnouncementListResponse> {
    return this.run(token, requestId, (context) => updateAnnouncementSettings(context, body));
  }

  remove(token: string | undefined, id: string, requestId?: string): Promise<void> {
    return this.runOn(token, id, requestId, (context, rowId) => deleteAnnouncement(context, rowId));
  }

  private async runOn<T>(
    token: string | undefined,
    id: string,
    requestId: string | undefined,
    work: (context: AdminContext, id: string) => Promise<T>,
  ): Promise<T> {
    if (!UUID.test(id)) throw new AuthError('NOT_FOUND');
    return this.run(token, requestId, (context) => work(context, id.toLowerCase()));
  }

  private run<T>(
    token: string | undefined,
    requestId: string | undefined,
    work: (context: AdminContext) => Promise<T>,
  ): Promise<T> {
    return runAdminCommand(
      { sessions: this.sessions, throttle: this.throttle },
      token,
      { exclusive: false, requestId },
      work,
    );
  }
}
