import type { PublicWedding } from '@repo/types';
import { icsFile } from '@repo/utils';

import { serverGet } from '../../_lib/api';
import { calendarEvent } from '../../_lib/calendar';

/** One event as an .ics file: Apple Calendar, Outlook and others open it directly. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const wedding = await serverGet<PublicWedding>('/public/wedding');
  const event = wedding?.events.find((e) => e.id === id);
  if (!wedding?.info || !event)
    return new Response('Không tìm thấy sự kiện', { status: 404 });
  return new Response(icsFile(calendarEvent(event, wedding.info)), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="thiep-cuoi.ics"',
    },
  });
}
