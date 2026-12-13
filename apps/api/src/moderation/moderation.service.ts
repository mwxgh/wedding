import { Injectable, Logger } from '@nestjs/common';

import { config } from '../config';

export interface Verdict {
  approve: boolean;
  /** Short reason in Vietnamese, shown to the admin when rejected. */
  reason: string;
}

export interface ReviewInput {
  authorName: string;
  message: string;
  image?: { buffer: Buffer; mimetype: string };
}

const TIMEOUT_MS = 20_000;
/** Larger photos are not sent to the model; they wait for an admin instead. */
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const SYSTEM = `Bạn kiểm duyệt ảnh check-in và lời chúc khách gửi tại một đám cưới Việt Nam.
Duyệt (approve=true) mọi nội dung bình thường: ảnh selfie, ảnh nhóm, ảnh tiệc, đồ ăn, sân khấu, ảnh mờ hay chụp vội; lời chúc ngắn, đùa vui, viết tắt, không dấu, hoặc để trống.
Từ chối (approve=false) chỉ khi có: ảnh khoả thân hay khiêu dâm, bạo lực hay máu me, cử chỉ hoặc biểu tượng thù ghét, ảnh chụp màn hình quảng cáo hay spam, nội dung xúc phạm cô dâu chú rể hay người khác, lời lẽ tục tĩu, chửi bới, quấy rối, chính trị, lừa đảo hoặc đường link quảng cáo.
Chỉ trả lời đúng một đối tượng JSON: {"approve": boolean, "reason": "lý do ngắn bằng tiếng Việt"}.`;

/**
 * Asks the language model whether a check-in may go on the wall. Returns
 * null when moderation is off, the photo is too large or the call fails, so
 * the entry waits for an admin as before.
 */
@Injectable()
export class ModerationService {
  private readonly logger = new Logger(ModerationService.name);

  get enabled(): boolean {
    return Boolean(config.ark.apiKey && config.ark.model);
  }

  async review({ authorName, message, image }: ReviewInput) {
    if (!this.enabled) return null;
    if (image && image.buffer.length > MAX_IMAGE_BYTES) return null;
    const content: unknown[] = [
      {
        type: 'text',
        text: `Tên người gửi: ${authorName}\nLời chúc: ${message || '(trống)'}`,
      },
    ];
    if (image) {
      content.push({
        type: 'image_url',
        image_url: {
          url: `data:${image.mimetype};base64,${image.buffer.toString('base64')}`,
        },
      });
    }
    try {
      const res = await fetch(`${config.ark.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${config.ark.apiKey}`,
        },
        body: JSON.stringify({
          model: config.ark.model,
          max_tokens: 300,
          // a verdict needs no visible reasoning; keeps it to about a second
          thinking: { type: 'disabled' },
          messages: [
            { role: 'system', content: SYSTEM },
            { role: 'user', content },
          ],
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) {
        throw new Error(
          `ModelArk ${res.status}: ${(await res.text()).slice(0, 300)}`,
        );
      }
      const json = (await res.json()) as {
        choices?: { message?: { content?: string | null } }[];
      };
      return parseVerdict(json.choices?.[0]?.message?.content ?? '');
    } catch (err) {
      this.logger.warn(
        `Check-in left for manual review: ${(err as Error).message}`,
      );
      return null;
    }
  }
}

/** The verdict object in a model answer (ignores reasoning and prose around it). */
export function parseVerdict(text: string): Verdict {
  const body = text.replace(/<think>[\s\S]*?<\/think>/g, '');
  const match = /\{[\s\S]*\}/.exec(body);
  if (!match) throw new Error('The model answered no JSON');
  const v = JSON.parse(match[0]) as Partial<Verdict>;
  if (typeof v.approve !== 'boolean')
    throw new Error('Verdict without approve');
  return {
    approve: v.approve,
    reason: typeof v.reason === 'string' ? v.reason.slice(0, 500) : '',
  };
}
