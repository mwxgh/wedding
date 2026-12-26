import { cn } from '@repo/ui/lib/utils';

/** 囍 (song hỷ,"double happiness") — decorative, hidden from screen readers. */
export function SongHy({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('font-han leading-none', className)}>
      囍
    </span>
  );
}

/** First letter of the given name (the last word): "Nguyễn Hạnh" → "H". */
export const initialOf = (name: string) =>
  name.trim().split(/\s+/).pop()?.charAt(0).toUpperCase() ?? '';

/**
 * The couple's initials in a square red seal, like the chop stamped on printed
 * Vietnamese invitations. Decorative: the names are always written out nearby.
 */
export function Monogram({
  groomName,
  brideName,
  className,
}: {
  groomName: string;
  brideName: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        `inline-flex size-16 rotate-[-4deg] items-center justify-center
        rounded-md bg-primary p-1 text-primary-foreground
        shadow-[0_6px_16px_-8px_rgb(154_27_30/0.8)]`,
        className,
      )}
    >
      <span
        className={`flex size-full items-center justify-center gap-[0.08em]
          rounded-[0.3rem] border border-gold-light/70 font-serif text-[1.6em]
          leading-none font-medium`}
      >
        {initialOf(groomName)}
        <span className="text-[0.55em] text-gold-light">·</span>
        {initialOf(brideName)}
      </span>
    </span>
  );
}

/** Hairline rule with a small line-art lotus in the middle. */
export function LotusDivider({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('flex items-center gap-3 text-gold', className)}
    >
      <span className="h-px w-12 bg-gradient-to-l from-current to-transparent" />
      <svg
        viewBox="0 0 40 24"
        className="h-5 w-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* middle petal, two side petals, the water line */}
        <path d="M20 3c4 4 4 11 0 16-4-5-4-12 0-16Z" />
        <path d="M18.5 19c-5-1-9-5-10-10 4 0 8 3 10 7" />
        <path d="M21.5 19c5-1 9-5 10-10-4 0-8 3-10 7" />
        <path d="M6 21h28" />
      </svg>
      <span className="h-px w-12 bg-gradient-to-r from-current to-transparent" />
    </span>
  );
}

/** Gold corner flourishes for a framed card; the parent must be `relative`. */
export function Corners({ className }: { className?: string }) {
  const corner = (pos: string) => (
    <svg
      key={pos}
      viewBox="0 0 40 40"
      className={cn('absolute size-10 sm:size-14', pos)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
    >
      <path d="M3 37V12a9 9 0 0 1 9-9h25" />
      <path d="M9 30V15a6 6 0 0 1 6-6h15" />
      <circle cx="9" cy="9" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
  return (
    <span
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-0 text-gold',
        className,
      )}
    >
      {corner('top-5 left-5 sm:top-7 sm:left-7')}
      {corner('top-5 right-5 rotate-90 sm:top-7 sm:right-7')}
      {corner('right-5 bottom-5 rotate-180 sm:right-7 sm:bottom-7')}
      {corner('bottom-5 left-5 -rotate-90 sm:bottom-7 sm:left-7')}
    </span>
  );
}

/** A large faint 囍 behind a section's content; the parent must be `relative isolate`. */
export function SongHyWatermark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        `pointer-events-none absolute inset-0 -z-10 flex items-center
        justify-center overflow-hidden`,
        className,
      )}
    >
      <SongHy className="text-[min(80vw,34rem)]" />
    </span>
  );
}
