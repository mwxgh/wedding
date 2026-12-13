'use client';

import { useRef } from 'react';

import {
  CheckIcon,
  DownloadIcon,
  EyeOffIcon,
  MessageSquareHeartIcon,
  QrCodeIcon,
  QuoteIcon,
  ShieldAlertIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

import type { AdminGuestbookEntry, ModerationStatus } from '@repo/types';
import { Avatar, AvatarFallback } from '@repo/ui/components/avatar';
import { Button } from '@repo/ui/components/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@repo/ui/components/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/components/dialog';
import { Empty } from '@repo/ui/components/empty';
import { ExportButton } from '@repo/ui/components/export-button';

import { StatusBadge } from '../../_components/common';
import { MODERATION_LABEL, formatDateTime } from '../../_lib/format';
import {
  useQueryParam,
  useRunner,
  useSetQuery,
  useUndoableDelete,
} from '../_lib/actions';
import { useAdminData, useAuth } from '../_lib/auth';
import { guestbookSheets } from '../_lib/exports';
import { ModerationTabs } from '../_lib/moderation-tabs';
import { ErrorAlert, ListSkeleton, PageHeader } from '../_lib/ui';

export default function GuestbookAdminPage() {
  const { api } = useAuth();
  // default tab is "Chờ duyệt"; "Tất cả" is stored as ?status=ALL
  const [param] = useQueryParam('status');
  // ?ai=1 (from the dashboard): only AI rejections nobody has looked at yet
  const [ai] = useQueryParam('ai');
  const setQuery = useSetQuery();
  const status = (param === 'ALL' ? '' : (param ?? 'PENDING')) as
    '' | ModerationStatus;
  const query = new URLSearchParams({
    ...(status && { status }),
    ...(ai === '1' && { ai: '1' }),
  }).toString();
  const { data, error, reload } = useAdminData<AdminGuestbookEntry[]>(
    `/admin/guestbook${query ? `?${query}` : ''}`,
  );
  const { run, isBusy } = useRunner();
  const { hidden, schedule } = useUndoableDelete(
    (id) => api(`/admin/guestbook/${id}`, { method: 'DELETE' }),
    reload,
  );
  const entries = data?.filter((e) => !hidden.has(e.id));

  const moderate = (id: string, next: ModerationStatus) =>
    run(
      id,
      async () => {
        await api(`/admin/guestbook/${id}`, {
          method: 'PATCH',
          body: { status: next },
        });
        await reload();
      },
      next === 'APPROVED' ? 'Đã duyệt lời chúc' : 'Đã ẩn lời chúc',
    );

  return (
    <>
      <PageHeader
        title="Sổ lưu bút"
        actions={
          <>
            <ModerationTabs
              value={status}
              onChange={(v) => setQuery({ status: v || 'ALL', ai: null })}
            />
            {ai === '1' && (
              <Button
                variant="secondary"
                size="sm"
                className="max-sm:h-11"
                onClick={() => setQuery({ ai: null })}
              >
                <ShieldAlertIcon data-icon="inline-start" aria-hidden />
                Chỉ bài AI từ chối
                <XIcon data-icon="inline-end" aria-hidden />
              </Button>
            )}
            <CheckinQr />
            <ExportButton
              fileName="So luu but"
              disabled={!data}
              sheets={() => guestbookSheets(entries ?? [])}
            />
          </>
        }
      />
      <ErrorAlert error={error} onRetry={reload} />
      {!data && !error && <ListSkeleton />}
      <div className="grid gap-4">
        {entries?.map((e) => (
          <Card key={e.id} className="transition-shadow">
            <CardHeader className="gap-y-3">
              <div className="flex items-center gap-3">
                <Avatar className="size-10 shrink-0">
                  <AvatarFallback
                    className={`bg-secondary text-base
                    text-secondary-foreground`}
                  >
                    {e.authorName.trim().charAt(0).toUpperCase() || '?'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col gap-1">
                  <CardTitle className="flex flex-wrap items-center gap-2">
                    <span className="truncate">{e.authorName}</span>
                    <StatusBadge status={e.status}>
                      {MODERATION_LABEL[e.status]}
                    </StatusBadge>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {formatDateTime(e.createdAt)}
                    {e.invitation && ` · Thiệp: ${e.invitation.name}`}
                  </CardDescription>
                </div>
              </div>
              <CardAction className="flex gap-1.5">
                {e.status !== 'APPROVED' && (
                  <Button
                    size="sm"
                    className="max-sm:h-11"
                    disabled={isBusy(e.id)}
                    onClick={() => moderate(e.id, 'APPROVED')}
                  >
                    <CheckIcon data-icon="inline-start" aria-hidden />
                    Duyệt
                  </Button>
                )}
                {e.status !== 'HIDDEN' && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="max-sm:h-11"
                    disabled={isBusy(e.id)}
                    onClick={() => moderate(e.id, 'HIDDEN')}
                  >
                    <EyeOffIcon data-icon="inline-start" aria-hidden />
                    Ẩn
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  data-tone="danger"
                  className="max-sm:size-11"
                  title="Xoá"
                  aria-label={`Xoá lời chúc của ${e.authorName}`}
                  disabled={isBusy(e.id)}
                  onClick={() =>
                    schedule(e.id, `Đã xoá lời chúc của ${e.authorName}`)
                  }
                >
                  <Trash2Icon aria-hidden />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {e.aiNote && (
                <p
                  className={`flex items-start gap-2 rounded-xl border
                  border-destructive/30 bg-destructive/10 px-3 py-2 text-sm
                  text-destructive`}
                >
                  <ShieldAlertIcon
                    aria-hidden
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span>
                    <span className="font-medium">AI đã ẩn:</span> {e.aiNote}
                  </span>
                </p>
              )}
              {e.photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- signed upload URL
                <img
                  src={e.photoUrl}
                  alt={`Ảnh check-in của ${e.authorName}`}
                  loading="lazy"
                  className={`aspect-square w-full max-w-64 rounded-xl
                  object-cover`}
                />
              )}
              {e.message && (
                <blockquote
                  className={`relative rounded-xl bg-muted/50 py-3 pr-4 pl-10
                  leading-relaxed whitespace-pre-line text-foreground/90`}
                >
                  <QuoteIcon
                    aria-hidden
                    className="absolute top-3 left-3 size-4 text-gold"
                  />
                  {e.message}
                </blockquote>
              )}
            </CardContent>
          </Card>
        ))}
        {entries && !entries.length && (
          <Empty
            icon={<MessageSquareHeartIcon />}
            title={
              status === 'PENDING'
                ? 'Không có lời chúc nào chờ duyệt'
                : 'Không có lời chúc nào'
            }
            description="Lời chúc mới của khách sẽ xuất hiện ở đây."
          />
        )}
      </div>
    </>
  );
}

/** QR for the party: opens the check-in camera; downloadable as a PNG to print. */
function CheckinQr() {
  const canvas = useRef<HTMLCanvasElement>(null);
  // the admin runs on the same origin as the guest site
  const url =
    typeof window === 'undefined' ? '' : `${window.location.origin}/checkin`;
  const download = () => {
    const a = document.createElement('a');
    a.href = canvas.current?.toDataURL('image/png') ?? '';
    a.download = 'qr-checkin.png';
    a.click();
  };
  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="outline" size="sm" className="max-sm:h-11" />}
      >
        <QrCodeIcon data-icon="inline-start" aria-hidden />
        QR check-in
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>QR check-in</DialogTitle>
          <DialogDescription>
            In mã này ở tiệc. Khách quét sẽ mở camera để chụp ảnh và gửi lời
            chúc; AI duyệt ngay, bài bị từ chối sẽ hiện ở đây.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-3">
          <QRCodeCanvas
            ref={canvas}
            value={url}
            size={1024}
            marginSize={2}
            level="M"
            className="size-64! rounded-xl"
          />
          <code className="text-xs break-all text-muted-foreground">{url}</code>
        </div>
        <Button onClick={download}>
          <DownloadIcon data-icon="inline-start" aria-hidden />
          Tải PNG để in
        </Button>
      </DialogContent>
    </Dialog>
  );
}
