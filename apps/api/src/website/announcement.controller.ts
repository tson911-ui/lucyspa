import type {
  WebsiteAnnouncementEnabledRequest,
  WebsiteAnnouncementInput,
  WebsiteAnnouncementListResponse,
  WebsiteAnnouncementReorderRequest,
  WebsiteAnnouncementResponse,
  WebsiteAnnouncementSettingsRequest,
  WebsiteAnnouncementUpdateRequest,
} from '@lucy-spa/contracts';
import { Body, Controller, Get, HttpCode, Inject, Param, Post, Req, Res } from '@nestjs/common';
import { ApiOkResponse, ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import type { Request, Response } from 'express';
import { sessionCookie } from '../auth/cookies.js';
import { API_ENVIRONMENT, type ApiEnvironment } from '../platform/tokens.js';
import { AnnouncementService } from './announcement.service.js';

const MAX_VERSION = 2_147_483_647;
// Bounds the body before the core normalizes it; the DB and the core hold the real limits.
const TEXT_BOUND = 1_200;

/** `string | null`, never `undefined`: the form always sends every field. */
const NullableText = (max: number) => (target: object, key: string) => {
  ApiProperty({ nullable: true, type: String })(target, key);
  ValidateIf((_object: unknown, value: unknown) => value !== null)(target, key);
  IsString()(target, key);
  MaxLength(max)(target, key);
};

class AnnouncementDto implements WebsiteAnnouncementInput {
  @NullableText(TEXT_BOUND) textVi!: string | null;
  @NullableText(TEXT_BOUND) textEn!: string | null;
  @NullableText(TEXT_BOUND) linkUrl!: string | null;
  @NullableText(TEXT_BOUND) linkLabelVi!: string | null;
  @NullableText(TEXT_BOUND) linkLabelEn!: string | null;
  @ApiProperty() @IsBoolean() isEnabled!: boolean;
}

class AnnouncementUpdateDto extends AnnouncementDto implements WebsiteAnnouncementUpdateRequest {
  @ApiProperty() @IsInt() @Min(1) @Max(MAX_VERSION) expectedVersion!: number;
}

class AnnouncementEnabledDto implements WebsiteAnnouncementEnabledRequest {
  @ApiProperty() @IsInt() @Min(1) @Max(MAX_VERSION) expectedVersion!: number;
  @ApiProperty() @IsBoolean() isEnabled!: boolean;
}

class AnnouncementReorderDto implements WebsiteAnnouncementReorderRequest {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(36, { each: true })
  orderedIds!: string[];
}

class AnnouncementSettingsDto implements WebsiteAnnouncementSettingsRequest {
  @ApiProperty() @IsInt() @Min(1) @Max(MAX_VERSION) expectedVersion!: number;
  @ApiProperty() @IsBoolean() enabled!: boolean;
  @ApiProperty() @IsInt() @Min(1) @Max(3_600) intervalSeconds!: number;
}

/**
 * The announcement bar above the customer header, admin side (Owner, 2026-10-21). `MANAGE_WEBSITE_CONTENT` is GLOBAL_ONLY, decided inside each command.
 * Every mutation is JSON `POST` like the rest of the API. `reorder` and `settings` are declared before the `:id` routes so they are never read as an id.
 */
@Controller('api/v1/website/announcements')
export class AnnouncementController {
  constructor(
    @Inject(API_ENVIRONMENT) private readonly environment: ApiEnvironment,
    @Inject(AnnouncementService) private readonly announcements: AnnouncementService,
  ) {}

  @Get()
  @ApiOkResponse({
    description: 'The settings of the bar and every announcement in the bar order.',
  })
  list(@Req() request: Request): Promise<WebsiteAnnouncementListResponse> {
    return this.announcements.list(this.session(request));
  }

  @Post('reorder')
  @HttpCode(200)
  @ApiOkResponse({
    description:
      'Save the whole order in one transaction. The ids must be exactly the existing announcements (CONFLICT otherwise).',
  })
  reorder(
    @Body() body: AnnouncementReorderDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<WebsiteAnnouncementListResponse> {
    return this.announcements.reorder(this.session(request), body, this.requestId(response));
  }

  @Post('settings')
  @HttpCode(200)
  @ApiOkResponse({
    description:
      'Switch the whole bar on or off and set the seconds between two messages (3 to 30; versioned).',
  })
  settings(
    @Body() body: AnnouncementSettingsDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<WebsiteAnnouncementListResponse> {
    return this.announcements.settings(this.session(request), body, this.requestId(response));
  }

  @Get(':id')
  @ApiOkResponse({ description: 'One announcement (MANAGE_WEBSITE_CONTENT).' })
  get(@Param('id') id: string, @Req() request: Request): Promise<WebsiteAnnouncementResponse> {
    return this.announcements.get(this.session(request), id);
  }

  @Post()
  @HttpCode(200)
  @ApiOkResponse({
    description:
      'Create an announcement at the end of the bar. More than 20 are refused (ANNOUNCEMENT_LIMIT).',
  })
  create(
    @Body() body: AnnouncementDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<WebsiteAnnouncementResponse> {
    return this.announcements.create(this.session(request), body, this.requestId(response));
  }

  @Post(':id/update')
  @HttpCode(200)
  @ApiOkResponse({ description: 'Replace the content of one announcement (versioned).' })
  update(
    @Param('id') id: string,
    @Body() body: AnnouncementUpdateDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<WebsiteAnnouncementResponse> {
    return this.announcements.update(this.session(request), id, body, this.requestId(response));
  }

  @Post(':id/enabled')
  @HttpCode(200)
  @ApiOkResponse({ description: 'Show or hide one announcement without touching its content.' })
  setEnabled(
    @Param('id') id: string,
    @Body() body: AnnouncementEnabledDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<WebsiteAnnouncementResponse> {
    return this.announcements.setEnabled(this.session(request), id, body, this.requestId(response));
  }

  @Post(':id/delete')
  @HttpCode(204)
  @ApiOkResponse({
    description:
      'Delete one announcement at any time; the order closes up and the audit event keeps it.',
  })
  async remove(
    @Param('id') id: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.announcements.remove(this.session(request), id, this.requestId(response));
  }

  private session(request: Request) {
    return sessionCookie(request.headers.cookie, this.environment.auth.cookieName);
  }

  private requestId(response: Response) {
    const value = response.getHeader('x-request-id');
    return typeof value === 'string' ? value : undefined;
  }
}
