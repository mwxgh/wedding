import { randomUUID } from 'node:crypto';

import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  type MessageEvent,
  NotFoundException,
  Param,
  Post,
  Req,
  Sse,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import type { Request } from 'express';
import type { Observable } from 'rxjs';

import { ModerationStatus, RsvpStatus } from '@repo/db';
import { PrismaService } from '@repo/db/nest';
import type { OkResponse } from '@repo/types';

import { sniffImage } from '../common/image-type';
import { RateLimiter } from '../common/rate-limit';
import {
  type PublicGalleryData,
  type PublicGuestbookEntryData,
  type PublicInvitationData,
  type PublicWeddingData,
  publicGuestbookSelect,
} from '../common/responses';
import { config } from '../config';
import { ModerationService } from '../moderation/moderation.service';
import { PayosService } from '../payos/payos.service';
import { PhotoService } from '../photos/photo.service';
import { StorageService } from '../storage/storage.service';
import { GuestbookFeed } from './guestbook-feed.service';
import { CheckinDto, GuestPhotoDto, GuestbookDto, RsvpDto } from './public.dto';

/** Check-in photos come resized from the camera page; this only stops abuse. */
const CHECKIN_MAX_BYTES = 8 * 1024 * 1024;
/**
 * Check-ins per client IP and minute. Generous because guests on the
 * venue Wi-Fi share one public IP; a script is still stopped quickly.
 */
const checkinLimiter = new RateLimiter(20, 60_000);
/** Wishes per client IP and minute, same reasoning as check-ins. */
const guestbookLimiter = new RateLimiter(20, 60_000);

@Controller('public')
export class PublicController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly photos: PhotoService,
    private readonly payos: PayosService,
    private readonly guestbookFeed: GuestbookFeed,
    private readonly moderation: ModerationService,
    private readonly storage: StorageService,
  ) {}

  @Get('wedding')
  async wedding(): Promise<PublicWeddingData> {
    const [info, events] = await Promise.all([
      this.prisma.weddingInfo.findUnique({
        where: { id: 1 },
        omit: { budget: true },
      }),
      this.prisma.event.findMany({
        orderBy: [{ sortOrder: 'asc' }, { startAt: 'asc' }],
      }),
    ]);
    return { info, events, giftChannels: await this.payos.enabledSides() };
  }

  @Get('invitations/:code')
  async invitation(@Param('code') code: string): Promise<PublicInvitationData> {
    const invitation = await this.findInvitation(code);
    return {
      code: invitation.code,
      name: invitation.name,
      side: invitation.side,
      maxGuests: invitation.maxGuests,
      showGift: invitation.showGift,
      guests: invitation.guests.map((g) => ({
        name: g.name,
        isChild: g.isChild,
      })),
      events: invitation.events.map((ie) => ({
        ...ie.event,
        rsvp: {
          status: ie.status,
          attendingCount: ie.attendingCount,
          message: ie.message,
          respondedAt: ie.respondedAt,
        },
        table: ie.table?.name ?? null,
      })),
    };
  }

  /**
   * Called by the guest's browser once the page is open. Reading the
   * invitation does not count: Zalo and Facebook fetch it for link previews.
   */
  @Post('invitations/:code/opened')
  @HttpCode(204)
  async opened(@Param('code') code: string): Promise<void> {
    await this.prisma.invitation.updateMany({
      where: { code, openedAt: null },
      data: { openedAt: new Date() },
    });
  }

  @Post('invitations/:code/rsvp')
  async rsvp(
    @Param('code') code: string,
    @Body() dto: RsvpDto,
  ): Promise<OkResponse> {
    const invitation = await this.findInvitation(code);
    const invitedEventIds = new Set(invitation.events.map((e) => e.eventId));

    for (const r of dto.responses) {
      if (!invitedEventIds.has(r.eventId))
        throw new BadRequestException('Sự kiện không hợp lệ');
      if (r.attendingCount > invitation.maxGuests) {
        throw new BadRequestException(`Tối đa ${invitation.maxGuests} khách`);
      }
    }

    const now = new Date();
    await this.prisma.$transaction(
      dto.responses.map((r) =>
        this.prisma.invitationEvent.update({
          where: {
            invitationId_eventId: {
              invitationId: invitation.id,
              eventId: r.eventId,
            },
          },
          data: {
            status: r.status,
            attendingCount:
              r.status === RsvpStatus.DECLINED ? 0 : r.attendingCount,
            message: r.message ?? null,
            respondedAt: now,
          },
        }),
      ),
    );
    return { ok: true };
  }

  @Get('guestbook')
  async guestbook(): Promise<PublicGuestbookEntryData[]> {
    const rows = await this.prisma.guestbookEntry.findMany({
      where: { status: ModerationStatus.APPROVED },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: publicGuestbookSelect,
    });
    return Promise.all(rows.map((r) => this.guestbookFeed.toPublic(r)));
  }

  /** Server-sent events: each entry as soon as an admin approves it */
  @Sse('guestbook/stream')
  guestbookStream(): Observable<MessageEvent> {
    return this.guestbookFeed.stream();
  }

  @Post('guestbook')
  async writeGuestbook(
    @Req() req: Request,
    @Body() dto: GuestbookDto,
  ): Promise<OkResponse> {
    if (!guestbookLimiter.hit(req.ip ?? 'unknown')) {
      throw new HttpException(
        'Bạn gửi nhanh quá, thử lại sau ít phút nhé',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const invitation = dto.invitationCode
      ? await this.prisma.invitation.findUnique({
          where: { code: dto.invitationCode },
        })
      : null;
    await this.prisma.guestbookEntry.create({
      data: {
        authorName: dto.authorName.trim(),
        message: dto.message.trim(),
        invitationId: invitation?.id ?? null,
      },
    });
    return { ok: true, pending: true };
  }

  /**
   * Check-in from the QR at the party: a photo, a name and maybe a wish,
   * open to anyone. The AI decides at once; approved ones go live on the
   * wall, rejected ones are hidden with the reason for the admin, and when
   * the AI is off or fails the entry waits for an admin like any wish.
   */
  @Post('checkin')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: CHECKIN_MAX_BYTES } }),
  )
  async checkin(
    @Req() req: Request,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: CheckinDto,
  ): Promise<OkResponse> {
    if (!checkinLimiter.hit(req.ip ?? 'unknown')) {
      throw new HttpException(
        'Bạn gửi nhanh quá, thử lại sau ít phút nhé',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (!file) throw new BadRequestException('Thiếu ảnh check-in');
    const type = sniffImage(file.buffer);
    if (!type) throw new BadRequestException('Chỉ hỗ trợ ảnh JPG, PNG, WEBP');

    const photoKey = `checkin/${randomUUID()}.${type.ext}`;
    await this.storage.put(photoKey, file.buffer, type.mime);

    try {
      const authorName = dto.authorName.trim();
      const message = dto.message?.trim() ?? '';
      const verdict = await this.moderation.review({
        authorName,
        message,
        image: { buffer: file.buffer, mimetype: type.mime },
      });
      const entry = await this.prisma.guestbookEntry.create({
        data: {
          authorName,
          message,
          photoKey,
          status: !verdict
            ? ModerationStatus.PENDING
            : verdict.approve
              ? ModerationStatus.APPROVED
              : ModerationStatus.HIDDEN,
          aiNote:
            verdict && !verdict.approve ? verdict.reason || 'AI từ chối' : null,
        },
      });
      if (entry.status === ModerationStatus.APPROVED) {
        await this.guestbookFeed.publish(entry);
      }
      return { ok: true, pending: entry.status !== ModerationStatus.APPROVED };
    } catch (err) {
      // no row points at the photo: do not leave it behind in storage
      await this.storage.remove(photoKey).catch(() => undefined);
      throw err;
    }
  }

  @Get('photos')
  async listPhotos(): Promise<PublicGalleryData> {
    const [albums, photos] = await Promise.all([
      this.prisma.album.findMany({ orderBy: { sortOrder: 'asc' } }),
      this.prisma.photo.findMany({
        where: { status: ModerationStatus.APPROVED },
        orderBy: { createdAt: 'desc' },
        take: 500,
      }),
    ]);
    const withUrls = await this.photos.withUrls(photos);
    return {
      albums,
      photos: withUrls.map((p) => ({
        id: p.id,
        albumId: p.albumId,
        caption: p.caption,
        url: p.url,
      })),
    };
  }

  @Post('photos')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: config.uploadMaxBytes } }),
  )
  async uploadPhoto(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: GuestPhotoDto,
  ): Promise<OkResponse> {
    const invitation = await this.findInvitation(dto.invitationCode);
    const guestAlbum = await this.prisma.album.findFirst({
      where: { isGuest: true },
    });
    await this.photos.upload({
      file,
      caption: dto.caption,
      albumId: guestAlbum?.id ?? null,
      invitationId: invitation.id,
      status: ModerationStatus.PENDING,
    });
    return { ok: true, pending: true };
  }

  private async findInvitation(code: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { code },
      include: {
        guests: true,
        events: {
          include: { event: true, table: true },
          orderBy: { event: { startAt: 'asc' } },
        },
      },
    });
    if (!invitation) throw new NotFoundException('Không tìm thấy thiệp mời');
    return invitation;
  }
}
