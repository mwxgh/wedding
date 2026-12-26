'use client';

import { useEffect, useState } from 'react';

import Counter from '@repo/ui/components/reactbits/counter';

const UNITS = [
  ['Ngày', 86_400_000],
  ['Giờ', 3_600_000],
  ['Phút', 60_000],
  ['Giây', 1_000],
] as const;

export function Countdown({ target }: { target: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // same-size placeholder until mounted, so the page does not jump
  if (now === null) {
    return <div aria-hidden className="h-[148px] sm:h-[176px]" />;
  }
  let diff = Math.max(0, new Date(target).getTime() - now);
  if (diff === 0) return null;

  // Screen readers get one stable sentence (minutes, not seconds); the
  // rolling digits (10 spans per place) are hidden from them
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);

  return (
    <div className="mx-auto grid max-w-3xl grid-cols-4 gap-2 sm:gap-4">
      <p className="sr-only">
        Còn {days} ngày {hours} giờ {minutes} phút đến ngày cưới
      </p>
      {UNITS.map(([label, ms]) => {
        const value = Math.floor(diff / ms);
        diff -= value * ms;
        return (
          <div
            key={label}
            aria-hidden
            // solid cream tiles: the section behind is the red band
            className={`flex flex-col items-center gap-2 rounded-3xl border
            border-gold-light/70 bg-card px-1 py-5 text-foreground
            shadow-[0_18px_40px_-24px_rgb(0_0_0/0.5)] sm:py-7`}
          >
            <Counter
              value={value}
              places={value >= 100 ? [100, 10, 1] : [10, 1]}
              fontSize={44}
              // room between stacked digits: old-style figures hang below the line
              padding={24}
              gap={2}
              horizontalPadding={4}
              textColor="var(--foreground)"
              fontWeight={300}
              // fade the next digit peeking past the edge into the tile colour
              gradientFrom="var(--card)"
              gradientHeight={14}
              counterStyle={{ fontFamily: 'var(--font-playfair), serif' }}
            />
            <span className="font-serif text-base text-gold italic sm:text-lg">
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
