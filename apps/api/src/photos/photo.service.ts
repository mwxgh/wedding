import { randomUUID } from 'node:crypto';

import { BadRequestException, Injectable } from '@nestjs/common';

import { ModerationStatus } from '@repo/db';
import type { Photo } from '@repo/db';
import { PrismaService } from '@repo/db/nest';
import type { OkResponse } from '@repo/types';

import { sniffImage } from '../common/image-type';
import { StorageService } from '../storage/storage.service';

export interface UploadInput {
  file: Express.Multer.File | undefined;
  caption?: string;
  albumId?: string | null;
  invitationId?: string | null;
  status: ModerationStatus;
}

@Injectable()
export class PhotoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async upload({ file, caption, albumId, invitationId, status }: UploadInput) {
    if (!file) throw new BadRequestException('Thiếu file ảnh');
    // HEIC is refused: most browsers cannot show it
    const type = sniffImage(file.buffer);
    if (!type) throw new BadRequestException('Chỉ hỗ trợ ảnh JPG, PNG, WEBP');

    const prefix = invitationId ? 'guests' : 'couple';
    const objectKey = `photos/${prefix}/${randomUUID()}.${type.ext}`;
    await this.storage.put(objectKey, file.buffer, type.mime);

    try {
      const photo = await this.prisma.photo.create({
        data: {
          objectKey,
          mimeType: type.mime,
          sizeBytes: file.size,
          caption: caption || null,
          albumId: albumId || null,
          invitationId: invitationId || null,
          status,
        },
      });
      return this.withUrl(photo);
    } catch (err) {
      // no row points at the file: do not leave it behind in storage
      await this.storage.remove(objectKey).catch(() => undefined);
      throw err;
    }
  }

  async remove(id: string): Promise<OkResponse> {
    const photo = await this.prisma.photo.delete({ where: { id } });
    await this.storage.remove(photo.objectKey).catch(() => undefined);
    return { ok: true };
  }

  async withUrl<T extends Photo>(photo: T): Promise<T & { url: string }> {
    return { ...photo, url: await this.storage.signedUrl(photo.objectKey) };
  }

  withUrls<T extends Photo>(photos: T[]): Promise<(T & { url: string })[]> {
    return Promise.all(photos.map((p) => this.withUrl(p)));
  }
}
