'use client';

import { useEffect, useState } from 'react';

import { useRouter } from 'next/navigation';

import {
  ArrowUpRightIcon,
  EyeIcon,
  EyeOffIcon,
  Loader2Icon,
} from 'lucide-react';

import type {
  AuthMethodsResponse,
  LoginRequest,
  LoginResponse,
  PublicWedding,
  WeddingInfo,
} from '@repo/types';
import { Button, buttonVariants } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { ModeToggle } from '@repo/ui/components/mode-toggle';

import { FormAlert, FormField } from '../../_components/common';
import { PUBLIC_API_URL, clientFetch } from '../../_lib/api';
import { dateParts } from '../../_lib/format';
import { useAuth } from '../_lib/auth';
import { countdown } from '../_lib/wedding-day';

const GOOGLE_FLOW_KEY = 'wedding_google_flow';

/** `?error=` codes from the Google callback (apps/api/src/auth/google.controller.ts) */
const GOOGLE_ERRORS: Record<string, string> = {
  not_admin: 'Tài khoản Google này không phải admin.',
  email_not_verified: 'Google chưa xác nhận email của tài khoản này.',
  cancelled: 'Đã huỷ đăng nhập bằng Google.',
  invalid_state: 'Phiên đăng nhập Google đã hết hạn, hãy thử lại.',
  google_off: 'Đăng nhập bằng Google chưa được bật.',
  google_error: 'Google không phản hồi, hãy thử lại.',
};

/** Google's "G" mark, in its own colours as the brand asks. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.9l-3.88-3.02c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.95H1.27v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.61H1.27a12 12 0 0 0 0 10.78l4.01-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.27 6.61l4.01 3.11C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

/**
 * The couple's announcement as a printed card: ivory paper, burgundy ink and a
 * gold rule, the same in both themes because it is a physical thing.
 */
function AnnouncementCard({ info }: { info: WeddingInfo | null }) {
  const date = info ? dateParts(info.weddingDate) : null;
  return (
    <figure
      className={`relative w-full max-w-[22rem] -rotate-2 rounded-sm
        bg-[#f8f2e7] px-10 py-14 text-center text-[#5a1019]
        shadow-[0_1px_2px_rgb(0_0_0/0.06),0_24px_48px_-16px_rgb(0_0_0/0.28)]
        motion-safe:animate-in motion-safe:duration-500 motion-safe:fade-in
        motion-safe:slide-in-from-bottom-2`}
    >
      {/* double gold rule a little inside the paper edge */}
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-3 border
          border-[#b8945a]/60`}
      />
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-4 border
          border-[#b8945a]/30`}
      />
      <span aria-hidden className="font-han text-4xl text-[#a27532]">
        囍
      </span>
      <figcaption className="mt-6 grid gap-1">
        <span className="text-xs text-[#6a4e46]">
          Trân trọng báo tin lễ thành hôn
        </span>
        {info ? (
          <span
            className="mt-3 grid gap-1 text-4xl leading-tight"
            style={{ fontFamily: 'var(--font-cormorant), serif' }}
          >
            <span>{info.groomName}</span>
            <span className="text-2xl text-[#a27532]">&amp;</span>
            <span>{info.brideName}</span>
          </span>
        ) : (
          <span
            className="mt-3 text-4xl"
            style={{ fontFamily: 'var(--font-cormorant), serif' }}
          >
            Wedding
          </span>
        )}
      </figcaption>
      {date && info && (
        <div className="mt-8 grid gap-1 text-sm text-[#6a4e46]">
          <span className="capitalize">{date.weekday}</span>
          <span
            className={`font-mono text-base tracking-[0.2em] text-[#5a1019]
            tabular-nums`}
          >
            {date.day}·{date.month}·{date.year}
          </span>
          <span className="mt-3 text-xs">{countdown(info.weddingDate)}</span>
        </div>
      )}
    </figure>
  );
}

export default function LoginPage() {
  const { login, token: activeToken } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [google, setGoogle] = useState(false);
  const [newToken, setNewToken] = useState<string | null>(null);
  const [info, setInfo] = useState<WeddingInfo | null>(null);

  useEffect(() => {
    // Google sign-in lands here with #token=… (success) or ?error=…
    const token = new URLSearchParams(window.location.hash.slice(1)).get(
      'token',
    );
    const code = new URLSearchParams(window.location.search).get('error');
    if (token || code) window.history.replaceState(null, '', '/admin/login');
    // Login CSRF: only take a token when this tab started the Google sign-in
    const started = sessionStorage.getItem(GOOGLE_FLOW_KEY);
    sessionStorage.removeItem(GOOGLE_FLOW_KEY);
    if (token && started) {
      login(token);
      setNewToken(token);
      return;
    }
    if (code) setError(GOOGLE_ERRORS[code] ?? 'Đăng nhập bằng Google lỗi.');
    clientFetch<AuthMethodsResponse>('/admin/auth/methods')
      .then((m) => setGoogle(m.google))
      .catch(() => setGoogle(false));
    clientFetch<PublicWedding>('/public/wedding')
      .then((w) => setInfo(w.info))
      .catch(() => setInfo(null));
  }, [login]);

  // Leave only once AuthProvider holds the new token: navigating earlier renders
  // /admin with the old one, and its guard sends the user straight back here
  useEffect(() => {
    if (newToken && newToken === activeToken) router.replace('/admin');
  }, [newToken, activeToken, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const body: LoginRequest = { email, password };
      const res = await clientFetch<LoginResponse>('/admin/auth/login', {
        body,
      });
      login(res.accessToken);
      setNewToken(res.accessToken);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  const googleButton = google && (
    <a
      href={`${PUBLIC_API_URL}/admin/auth/google`}
      onClick={() => sessionStorage.setItem(GOOGLE_FLOW_KEY, '1')}
      className={buttonVariants({
        variant: 'outline',
        size: 'lg',
        className: 'h-11 w-full',
      })}
    >
      <GoogleMark />
      Tiếp tục với Google
    </a>
  );

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col p-6 md:p-8">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-sm font-medium">
            <span
              aria-hidden
              className={`grid size-7 place-items-center rounded-md bg-primary
                text-xs text-primary-foreground`}
            >
              W
            </span>
            Wedding Admin
          </span>
          <ModeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center py-12">
          <div
            className={`flex w-full max-w-sm flex-col gap-6
              motion-safe:animate-in motion-safe:duration-300
              motion-safe:fade-in motion-safe:slide-in-from-bottom-1`}
          >
            <div className="grid gap-1.5">
              <h1 className="text-2xl font-semibold tracking-tight">
                Đăng nhập
              </h1>
              <p className="text-sm text-muted-foreground">
                Quản lý thiệp mời, khách mời và kế hoạch cưới
              </p>
            </div>

            {error && <FormAlert tone="error">{error}</FormAlert>}

            {googleButton}
            {google && (
              <div
                className={`flex items-center gap-3 text-xs
                text-muted-foreground`}
              >
                <span className="h-px flex-1 bg-border" />
                hoặc dùng email
                <span className="h-px flex-1 bg-border" />
              </div>
            )}

            <form onSubmit={submit} className="flex flex-col gap-4">
              <FormField label="Email" htmlFor="email">
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="username"
                  className="h-11"
                />
              </FormField>
              <FormField label="Mật khẩu" htmlFor="password">
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    className="h-11 pr-12"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute top-1/2 right-1 -translate-y-1/2"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    aria-pressed={showPassword}
                    aria-controls="password"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? (
                      <EyeOffIcon aria-hidden />
                    ) : (
                      <EyeIcon aria-hidden />
                    )}
                  </Button>
                </div>
              </FormField>
              <Button
                type="submit"
                size="lg"
                disabled={loading}
                className="mt-1 h-11"
              >
                {loading && (
                  <Loader2Icon
                    data-icon="inline-start"
                    aria-hidden
                    className="animate-spin motion-reduce:animate-none"
                  />
                )}
                {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
              </Button>
            </form>
          </div>
        </div>

        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1 self-start rounded-sm
            text-sm text-muted-foreground transition-colors
            hover:text-foreground focus-visible:ring-3
            focus-visible:ring-ring/50 focus-visible:outline-none`}
        >
          Xem trang cưới
          <ArrowUpRightIcon aria-hidden className="size-4" />
        </a>
      </div>

      <div
        className={`relative hidden items-center justify-center overflow-hidden
          border-l bg-muted p-12 lg:flex`}
      >
        <AnnouncementCard info={info} />
      </div>
    </main>
  );
}
