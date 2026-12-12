'use client';

import { Suspense, useEffect } from 'react';

import { usePathname } from 'next/navigation';

import { ConfirmProvider } from '@repo/ui/components/confirm-dialog';
import { ThemeProvider } from '@repo/ui/components/theme';
import { TooltipProvider } from '@repo/ui/components/tooltip';
import { themeScript } from '@repo/ui/lib/theme-script';

import { AdminShell } from './_components/admin-shell';
import { AuthProvider, useAuth } from './_lib/auth';

/**
 * Runs while the browser parses the server HTML, so a dark admin never flashes
 * white. React never runs scripts it renders on the client and warns about
 * them, so the client render marks it `text/plain`.
 */
function ThemeScript() {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: themeScript() }}
    />
  );
}

/** The guest pages are light only: drop the admin's theme class on the way out. */
function useClearThemeOnLeave() {
  useEffect(
    () => () => {
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      root.style.colorScheme = '';
    },
    [],
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { ready, token } = useAuth();
  if (pathname === '/admin/login') return <>{children}</>;
  if (!ready || !token) return null;
  return <AdminShell>{children}</AdminShell>;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  useClearThemeOnLeave();
  return (
    <div data-theme="admin" className="min-h-dvh bg-background leading-normal">
      <ThemeScript />
      <ThemeProvider>
        <TooltipProvider>
          <AuthProvider>
            <ConfirmProvider>
              <Gate>
                {/* pages read filters/tabs from the URL (useSearchParams) */}
                <Suspense>{children}</Suspense>
              </Gate>
            </ConfirmProvider>
          </AuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </div>
  );
}
