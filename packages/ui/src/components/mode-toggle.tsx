'use client';

import { flushSync } from 'react-dom';

import { MoonIcon, SunIcon } from 'lucide-react';

import { Button } from '#components/button';
import { useTheme } from '#components/theme';

type Theme = 'light' | 'dark';

/**
 * Switches the theme with a circle that grows from `origin` (View Transitions API). Browsers
 * without it, and people who prefer reduced motion, get the plain instant switch.
 */
function switchTheme(
  next: Theme,
  origin: { x: number; y: number },
  setTheme: (theme: Theme) => void,
) {
  const root = document.documentElement;
  const apply = () => {
    // Class first: the snapshot is taken right after this callback
    root.classList.remove('light', 'dark');
    root.classList.add(next);
    root.style.colorScheme = next;
    flushSync(() => setTheme(next));
  };
  if (
    typeof document.startViewTransition !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    setTheme(next);
    return;
  }
  // Only the circle animates: switch off the default cross-fade
  const style = document.createElement('style');
  style.textContent = `::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}`;
  document.head.appendChild(style);
  const radius = Math.hypot(
    Math.max(origin.x, window.innerWidth - origin.x),
    Math.max(origin.y, window.innerHeight - origin.y),
  );
  const transition = document.startViewTransition(apply);
  // Both promises reject when the transition is skipped (hidden tab, a second click): the
  // theme still changes, only the circle is lost
  transition.ready
    .then(() =>
      root.animate(
        {
          clipPath: [
            `circle(0px at ${origin.x}px ${origin.y}px)`,
            `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
          ],
        },
        {
          duration: 500,
          easing: 'cubic-bezier(0.2, 0, 0, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      ),
    )
    .catch(() => {});
  transition.finished.catch(() => {}).finally(() => style.remove());
}

/**
 * One click switches light ↔ dark (from whatever is shown now, including the OS theme). Needs
 * the ThemeProvider (`#components/theme`) above it. The icon swaps through the `dark:` variant,
 * so the server render never depends on the theme.
 */
export function ModeToggle({ label = 'Đổi giao diện sáng / tối' }) {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      className="relative"
      onClick={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        switchTheme(
          resolvedTheme === 'dark' ? 'light' : 'dark',
          { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
          setTheme,
        );
      }}
    >
      <SunIcon
        aria-hidden
        className={`scale-100 rotate-0 transition-transform duration-300
          dark:scale-0 dark:-rotate-90`}
      />
      <MoonIcon
        aria-hidden
        className={`absolute scale-0 rotate-90 transition-transform duration-300
          dark:scale-100 dark:rotate-0`}
      />
    </Button>
  );
}
