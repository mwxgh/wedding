import { Injectable, Logger, type MessageEvent } from '@nestjs/common';

import { type Observable, Subject, interval, map, merge } from 'rxjs';

import type {
  GuestbookRow,
  PublicGuestbookEntryData,
} from '../common/responses';
import { StorageService } from '../storage/storage.service';

/**
 * In-process fan-out of newly approved guestbook entries to SSE clients.
 * Fine for the single api instance we run; several instances would need a
 * shared bus (e.g. Redis pub/sub) instead.
 */
@Injectable()
export class GuestbookFeed {
  private readonly logger = new Logger(GuestbookFeed.name);
  private readonly approved = new Subject<PublicGuestbookEntryData>();

  constructor(private readonly storage: StorageService) {}

  /** The public shape of a row: its check-in photo as a signed URL. */
  async toPublic({
    photoKey,
    ...entry
  }: GuestbookRow): Promise<PublicGuestbookEntryData> {
    return {
      ...entry,
      photoUrl: photoKey ? await this.storage.signedUrl(photoKey) : null,
    };
  }

  /** Never throws: the entry is already saved, the live push is a bonus. */
  async publish({
    id,
    authorName,
    message,
    createdAt,
    photoKey,
  }: GuestbookRow) {
    try {
      this.approved.next(
        await this.toPublic({ id, authorName, message, createdAt, photoKey }),
      );
    } catch (err) {
      this.logger.warn(`Wish ${id} not pushed live: ${(err as Error).message}`);
    }
  }

  /** `wish` events, plus a `ping` every 25 s so proxies keep the stream open. */
  stream(): Observable<MessageEvent> {
    return merge(
      this.approved.pipe(map((data) => ({ type: 'wish', data }))),
      interval(25_000).pipe(map(() => ({ type: 'ping', data: '' }))),
    );
  }
}
