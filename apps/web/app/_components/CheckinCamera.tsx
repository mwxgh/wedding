'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  CheckIcon,
  ChevronLeftIcon,
  ImageIcon,
  Loader2Icon,
  RefreshCwIcon,
  SendIcon,
  XIcon,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import { cn } from '@repo/ui/lib/utils';

import { clientFetch } from '../_lib/api';

/** Side of the square photo sent to the api (JPEG, roughly 150–300 KB). */
const SIZE = 1080;
const NAME_KEY = 'checkin-name';
const EASE = [0.22, 1, 0.36, 1] as const;

type Facing = 'user' | 'environment';
type Shot = { blob: Blob; url: string };

/** Centre square of an image or video frame as a JPEG, mirrored for selfies. */
function squareJpeg(
  source: CanvasImageSource,
  width: number,
  height: number,
  mirror: boolean,
): Promise<Blob> {
  const side = Math.min(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  if (mirror) {
    ctx.translate(SIZE, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(
    source,
    (width - side) / 2,
    (height - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE,
  );
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Không xử lý được ảnh'))),
      'image/jpeg',
      0.86,
    ),
  );
}

/**
 * The check-in screen opened by the QR at the party: a rounded square
 * viewfinder with one big shutter, then the photo with a wish bubble on it
 * and the guest's name, sent straight to the guestbook.
 */
export function CheckinCamera({ couple }: { couple?: string }) {
  const reduce = useReducedMotion();
  const video = useRef<HTMLVideoElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  // The <video> can mount after the stream is ready (it waits for the "sent"
  // view's exit animation), so whichever comes second connects the two.
  const attachVideo = useCallback((el: HTMLVideoElement | null) => {
    video.current = el;
    if (el && stream.current) el.srcObject = stream.current;
  }, []);
  const fileInput = useRef<HTMLInputElement>(null);
  const [facing, setFacing] = useState<Facing>('user');
  const [ready, setReady] = useState(false);
  const [camError, setCamError] = useState(false);
  const [flash, setFlash] = useState(0);
  const [shot, setShot] = useState<Shot | null>(null);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ pending: boolean } | null>(null);

  useEffect(() => setName(localStorage.getItem(NAME_KEY) ?? ''), []);

  // Live camera while there is no photo; stopped when one is taken
  useEffect(() => {
    if (shot || sent) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError(true);
      return;
    }
    let cancelled = false;
    setReady(false);
    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: facing,
          width: { ideal: 1920 },
          height: { ideal: 1920 },
        },
        audio: false,
      })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        setCamError(false);
        if (video.current) video.current.srcObject = s;
      })
      .catch(() => !cancelled && setCamError(true));
    return () => {
      cancelled = true;
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
    };
  }, [facing, shot, sent]);

  // free the preview URL when the photo is replaced or the page closes
  useEffect(
    () => () => {
      if (shot) URL.revokeObjectURL(shot.url);
    },
    [shot],
  );

  const keep = (blob: Blob) => {
    setError(null);
    setShot({ blob, url: URL.createObjectURL(blob) });
  };

  async function capture() {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    setFlash((n) => n + 1);
    try {
      keep(await squareJpeg(v, v.videoWidth, v.videoHeight, facing === 'user'));
    } catch {
      setError('Không chụp được ảnh, bạn thử lại nhé.');
    }
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file);
      keep(await squareJpeg(bitmap, bitmap.width, bitmap.height, false));
      bitmap.close();
    } catch {
      setError('Không đọc được ảnh này, bạn thử ảnh khác nhé.');
    }
  }

  async function send() {
    if (!shot || !name.trim()) return;
    setSending(true);
    setError(null);
    try {
      const body = new FormData();
      body.append('file', shot.blob, 'checkin.jpg');
      body.append('authorName', name.trim());
      if (message.trim()) body.append('message', message.trim());
      const res = await clientFetch<{ pending?: boolean }>('/public/checkin', {
        body,
      });
      localStorage.setItem(NAME_KEY, name.trim());
      setSent({ pending: !!res.pending });
      setShot(null);
      setMessage('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  const again = () => {
    setSent(null);
    setShot(null);
  };

  return (
    <main
      data-theme="invite"
      className={`flex min-h-dvh flex-col items-center bg-[#141012] px-5
        pt-[max(1.25rem,env(safe-area-inset-top))]
        pb-[max(1.5rem,env(safe-area-inset-bottom))] text-white`}
    >
      <header className="flex w-full max-w-md flex-col items-center text-center">
        <div className="relative flex w-full items-center justify-center">
          {/* for guests who would rather not take a photo */}
          <a
            href="/"
            className={`absolute left-0 flex h-9 items-center gap-1.5
              rounded-full bg-white/10 pr-3.5 pl-2.5 text-sm font-medium
              transition-colors outline-none hover:bg-white/20
              focus-visible:ring-2 focus-visible:ring-gold-light/60`}
          >
            <ChevronLeftIcon aria-hidden className="size-4" />
            Thiệp cưới
          </a>
          <span
            className={
              'rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium'
            }
          >
            Check-in
          </span>
        </div>
        {couple && (
          <p className="mt-3 font-serif text-2xl text-gold-light italic">
            {couple}
          </p>
        )}
      </header>

      <div className="flex w-full max-w-md flex-1 flex-col justify-center py-6">
        <AnimatePresence mode="wait">
          {sent ? (
            <motion.div
              key="sent"
              initial={{ opacity: 0, scale: reduce ? 1 : 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="flex flex-col items-center text-center"
            >
              <span
                className={`grid size-24 place-items-center rounded-full
                  bg-gold-light text-[#141012]`}
              >
                <CheckIcon aria-hidden className="size-11" strokeWidth={2.5} />
              </span>
              <h1 className="mt-6 font-serif text-4xl">Cảm ơn bạn!</h1>
              <p role="status" className="mt-2 max-w-xs text-white/70">
                {sent.pending
                  ? 'Ảnh và lời chúc đang chờ cô dâu chú rể xem qua.'
                  : 'Ảnh và lời chúc của bạn đã lên tường lời chúc.'}
              </p>
              <div className="mt-8 grid w-full max-w-xs gap-3">
                <button
                  type="button"
                  onClick={again}
                  className={`h-12 rounded-full bg-white font-medium
                    text-[#141012] outline-none focus-visible:ring-4
                    focus-visible:ring-gold-light/50`}
                >
                  Chụp thêm tấm nữa
                </button>
                <a
                  href="/#loi-chuc"
                  className={`grid h-12 place-items-center rounded-full
                    bg-white/10 font-medium outline-none focus-visible:ring-4
                    focus-visible:ring-gold-light/50`}
                >
                  Xem tường lời chúc
                </a>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="camera"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {/* the rounded square viewfinder, or the photo just taken */}
              <div
                className={`relative aspect-square w-full overflow-hidden
                  rounded-[2.75rem] bg-white/[0.06]`}
              >
                {shot ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local blob preview
                  <motion.img
                    src={shot.url}
                    alt="Ảnh bạn vừa chụp"
                    initial={{ scale: reduce ? 1 : 1.04 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, ease: EASE }}
                    className="size-full object-cover"
                  />
                ) : camError ? (
                  <div
                    className={`flex size-full flex-col items-center
                      justify-center gap-3 p-8 text-center text-white/70`}
                  >
                    <ImageIcon aria-hidden className="size-10" />
                    <p>
                      Chưa mở được camera. Bạn cho phép camera trong trình
                      duyệt, hoặc chọn ảnh có sẵn bên dưới.
                    </p>
                  </div>
                ) : (
                  <video
                    ref={attachVideo}
                    autoPlay
                    playsInline
                    muted
                    onLoadedData={() => setReady(true)}
                    aria-label="Khung camera"
                    className={cn(
                      'size-full object-cover transition-opacity duration-500',
                      facing === 'user' && '-scale-x-100',
                      ready ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                )}

                {/* the wish as a bubble on the photo */}
                {shot && (
                  <div
                    className={
                      'absolute inset-x-5 bottom-5 flex justify-center'
                    }
                  >
                    <label htmlFor="checkin-message" className="sr-only">
                      Lời chúc (tuỳ chọn)
                    </label>
                    <input
                      id="checkin-message"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      maxLength={200}
                      placeholder="Thêm lời chúc…"
                      className={`field-sizing-content max-w-full min-w-44
                        rounded-full bg-black/45 px-5 py-2.5 text-center
                        font-medium text-white backdrop-blur-md outline-none
                        placeholder:text-white/70 focus-visible:ring-2
                        focus-visible:ring-white/60`}
                    />
                  </div>
                )}

                {/* shutter flash */}
                <AnimatePresence>
                  {flash > 0 && !reduce && (
                    <motion.span
                      key={flash}
                      aria-hidden
                      initial={{ opacity: 0.85 }}
                      animate={{ opacity: 0 }}
                      transition={{ duration: 0.45 }}
                      className="pointer-events-none absolute inset-0 bg-white"
                    />
                  )}
                </AnimatePresence>
              </div>

              {shot && (
                <div className="mt-5">
                  <label htmlFor="checkin-name" className="sr-only">
                    Tên của bạn
                  </label>
                  <input
                    id="checkin-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={100}
                    autoComplete="name"
                    placeholder="Tên của bạn"
                    className={`h-12 w-full rounded-full bg-white/10 px-5
                      text-center text-lg text-white outline-none
                      placeholder:text-white/50 focus-visible:ring-2
                      focus-visible:ring-gold-light/60`}
                  />
                </div>
              )}

              <p
                role="alert"
                className="mt-3 min-h-6 text-center text-sm text-[#ffb4b4]"
              >
                {error}
              </p>

              {/* controls: side button | big round button | side button */}
              <div className="mt-2 grid grid-cols-3 items-center">
                {shot ? (
                  <SideButton label="Chụp lại" onClick={() => setShot(null)}>
                    <XIcon aria-hidden />
                  </SideButton>
                ) : (
                  <SideButton
                    label="Chọn ảnh có sẵn"
                    onClick={() => fileInput.current?.click()}
                  >
                    <ImageIcon aria-hidden />
                  </SideButton>
                )}

                {shot ? (
                  <button
                    type="button"
                    onClick={send}
                    disabled={sending || !name.trim()}
                    aria-label="Gửi ảnh và lời chúc"
                    className={`mx-auto grid size-20 place-items-center
                      rounded-full bg-gold-light text-[#141012]
                      transition-[scale,opacity] outline-none
                      focus-visible:ring-4 focus-visible:ring-white/60
                      active:scale-95 disabled:opacity-40`}
                  >
                    {sending ? (
                      <Loader2Icon
                        aria-hidden
                        className="size-8 animate-spin"
                      />
                    ) : (
                      <SendIcon aria-hidden className="size-8" />
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={capture}
                    disabled={camError || !ready}
                    aria-label="Chụp ảnh"
                    className={`mx-auto grid size-20 place-items-center
                      rounded-full ring-4 ring-gold-light ring-offset-4
                      ring-offset-[#141012] transition-[scale] outline-none
                      focus-visible:ring-white active:scale-90
                      disabled:opacity-40`}
                  >
                    <span className="size-16 rounded-full bg-white" />
                  </button>
                )}

                {!shot && !camError ? (
                  <SideButton
                    label="Đổi camera"
                    onClick={() =>
                      setFacing((f) => (f === 'user' ? 'environment' : 'user'))
                    }
                  >
                    <RefreshCwIcon aria-hidden />
                  </SideButton>
                ) : (
                  <span />
                )}
              </div>

              {shot && !name.trim() && (
                <p className="mt-3 text-center text-sm text-white/60">
                  Điền tên để gửi nhé
                </p>
              )}

              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void pick(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}

function SideButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`mx-auto grid size-12 place-items-center rounded-full
        bg-white/10 transition-colors outline-none hover:bg-white/20
        focus-visible:ring-2 focus-visible:ring-gold-light/60 [&_svg]:size-5`}
    >
      {children}
    </button>
  );
}
