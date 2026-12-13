import { cn } from '@repo/ui/lib/utils';

/** 囍 (song hỷ,"double happiness") — decorative, hidden from screen readers. */
export function SongHy({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('font-han leading-none', className)}>
      囍
    </span>
  );
}
