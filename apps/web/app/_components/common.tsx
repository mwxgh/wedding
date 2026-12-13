import {
  type ComponentProps,
  Fragment,
  type ReactElement,
  type ReactNode,
  cloneElement,
  isValidElement,
  useId,
} from 'react';

import { Alert, AlertDescription } from '@repo/ui/components/alert';
import { Badge } from '@repo/ui/components/badge';
import { Field, FieldLabel } from '@repo/ui/components/field';
import { cn } from '@repo/ui/lib/utils';

import { RevealWords } from './Reveal';

export function Container({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('mx-auto w-full max-w-6xl px-5 sm:px-8', className)}
      {...props}
    />
  );
}

/** Unsplash photo URL at a given width. */
export const unsplash = (id: string, w = 900) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=60&auto=format&fit=crop`;

/** Stock photos behind each section, blurred into a soft wash. */
export const BACKDROPS = {
  hero: '1583939003579-730e3918a45a',
  countdown: '1525258946800-98cfd641d0de',
  invitation: '1515934751635-c81c6bc9a2d8',
  story: '1519741497674-611481863552',
  events: '1469371670807-013ccf25f16a',
  album: '1460978812857-470ed1c77af0',
  rsvp: '1522673607200-164d1b6ce486',
  upload: '1465495976277-4387d4b0b4c6',
  gift: '1606800052052-a08af7148866',
  wishes: '1529636798458-92182e662485',
  footer: '1520854221256-17451cc331bf',
};

/**
 * A softly blurred photo behind its (relative, isolated) parent, washed with the page
 * colour and fading into it at the top and bottom so sections blend together.
 */
export function Backdrop({ photo, dark }: { photo: string; dark?: boolean }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative stock photo */}
      <img
        src={unsplash(photo, 1400)}
        alt=""
        loading="lazy"
        decoding="async"
        className="size-full scale-105 object-cover blur-[2px]"
      />
      <div
        className={cn(
          'absolute inset-0 bg-gradient-to-b',
          dark
            ? 'from-foreground/90 via-foreground/55 to-foreground/90'
            : 'from-background/90 via-background/40 to-background/90',
        )}
      />
    </div>
  );
}

export function Section({
  id,
  photo,
  dark,
  className,
  children,
}: {
  id?: string;
  /** Unsplash photo id for the blurred backdrop. */
  photo?: string;
  dark?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        'relative isolate scroll-mt-4 py-20 sm:py-28',
        dark && 'bg-foreground text-background',
        className,
      )}
    >
      {photo && <Backdrop photo={photo} dark={dark} />}
      <Container>{children}</Container>
    </section>
  );
}

export function SectionTitle({
  script,
  title,
  dark,
}: {
  /** Small italic lead-in above the title. */
  script: string;
  title: string;
  /** On a dark band: lighter accents keep their contrast. */
  dark?: boolean;
}) {
  return (
    <div className="mb-12 flex flex-col items-center text-center sm:mb-16">
      <span
        className={cn(
          'font-serif text-xl italic sm:text-2xl',
          dark ? 'text-gold-light' : 'text-gold',
        )}
      >
        {script}
      </span>
      <h2
        className={`mt-2 max-w-4xl font-serif text-5xl leading-[1.05] font-light
          tracking-tight text-balance sm:text-6xl lg:text-7xl`}
      >
        <RevealWords text={title} />
      </h2>
      <span
        aria-hidden
        className={cn(
          'mt-6 h-px w-16',
          dark ? 'bg-gold-light/50' : 'bg-gold/50',
        )}
      />
    </div>
  );
}

/** Endless horizontal ticker; pure CSS, paused under reduced motion. */
export function Marquee({
  items,
  className,
}: {
  items: string[];
  className?: string;
}) {
  // repeated so one row is wider than any screen; the copy makes it seamless
  const row = (key: string) => (
    <div
      key={key}
      aria-hidden
      className={`flex shrink-0 animate-marquee items-center gap-[0.5em]
        pr-[0.5em] motion-reduce:animate-none`}
    >
      {Array.from({ length: 6 }, () => items)
        .flat()
        .map((t, i) => (
          <Fragment key={i}>
            <span>{t}</span>
            <span className="size-[0.18em] rounded-full bg-current" />
          </Fragment>
        ))}
    </div>
  );
  return (
    <div className={cn('flex overflow-hidden whitespace-nowrap', className)}>
      <span className="sr-only">{items.join(' · ')}</span>
      {row('a')}
      {row('b')}
    </div>
  );
}

const TONE = {
  success: 'border-success/30 bg-success/10 text-success',
  danger: 'border-destructive/30 bg-destructive/10 text-destructive',
  warning: 'border-warning/30 bg-warning/10 text-warning',
};

const STATUS_TONES: Record<string, string> = {
  ATTENDING: TONE.success,
  APPROVED: TONE.success,
  DECLINED: TONE.danger,
  HIDDEN: TONE.danger,
  MAYBE: TONE.warning,
  PENDING: TONE.warning,
};

/** Badge colored by RSVP / moderation status. */
export function StatusBadge({
  status,
  children,
}: {
  status?: string;
  children: ReactNode;
}) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        'h-6 border-border/60 px-2.5 tracking-wide',
        status && STATUS_TONES[status],
      )}
    >
      {children}
    </Badge>
  );
}

/**
 * Label + control. Without `htmlFor`, a single child element gets a generated
 * `id` (unless it has one) so the label is programmatically tied to it.
 * Pass `htmlFor` when the control is nested inside a wrapper.
 */
export function FormField({
  label,
  htmlFor,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}) {
  const autoId = useId();
  let id = htmlFor;
  let content = children;
  if (!htmlFor && isValidElement<{ id?: string }>(children)) {
    const own = children.props.id;
    id = own ?? autoId;
    if (!own)
      content = cloneElement(children as ReactElement<{ id?: string }>, { id });
  }
  return (
    <Field className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {content}
    </Field>
  );
}

/** Lays out several FormFields side by side, wrapping on small screens. */
export function FieldRow({ children }: { children: ReactNode }) {
  return (
    <div
      className={'grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]'}
    >
      {children}
    </div>
  );
}

export function FormAlert({
  tone,
  children,
}: {
  tone: 'success' | 'error';
  children: ReactNode;
}) {
  return (
    <Alert
      variant={tone === 'error' ? 'destructive' : 'default'}
      className={cn(
        'rounded-xl',
        tone === 'success' &&
          'border-primary/20 bg-secondary text-secondary-foreground',
      )}
    >
      <AlertDescription
        className={cn(tone === 'success' && 'text-secondary-foreground')}
      >
        {children}
      </AlertDescription>
    </Alert>
  );
}
