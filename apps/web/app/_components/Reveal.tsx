'use client';

import { Fragment, type ReactNode } from 'react';

import { motion } from 'motion/react';

import { cn } from '@repo/ui/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Fade a block in when it scrolls into view. Under reduced motion the CSS
 * overrides keep it visible and still (no JS check, so SSR markup matches).
 */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32, filter: 'blur(10px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 1.2, delay, ease: EASE }}
      className={cn(
        `motion-reduce:[transform:none]! motion-reduce:opacity-100!
        motion-reduce:filter-none!`,
        className,
      )}
    >
      {children}
    </motion.div>
  );
}

/**
 * Words drift up out of a soft blur, one after another: on scroll into view,
 * or when `play` turns true. Reduced motion shows them in place (CSS override).
 */
export function RevealWords({
  text,
  play,
  delay = 0,
  className,
}: {
  text: string;
  play?: boolean;
  delay?: number;
  className?: string;
}) {
  const words = text.split(/\s+/).filter(Boolean);
  const trigger =
    play === undefined
      ? { whileInView: 'show', viewport: { once: true, amount: 0.5 } }
      : { animate: play ? 'show' : 'hidden' };
  return (
    <motion.span
      className={cn('inline', className)}
      initial="hidden"
      {...trigger}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.09, delayChildren: delay } },
      }}
    >
      {words.map((w, i) => (
        <Fragment key={i}>
          <motion.span
            className={`inline-block motion-reduce:transform-none!
            motion-reduce:opacity-100! motion-reduce:filter-none!`}
            variants={{
              hidden: { opacity: 0, y: '0.35em', filter: 'blur(8px)' },
              show: {
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                transition: { duration: 1.1, ease: EASE },
              },
            }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 && ' '}
        </Fragment>
      ))}
    </motion.span>
  );
}
