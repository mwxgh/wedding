import { dateParts, formatTime } from '../_lib/format';
import { Reveal, RevealWords } from './Reveal';
import { Corners, Monogram, SongHyWatermark } from './ornaments';

/**
 * The formal "báo hỷ" as a framed card under the couple's seal: the families, the announcement
 * line, the couple, when and where; on personal pages the guest's invitation
 * follows as a rose card.
 */
export function Announcement({
  groomName,
  brideName,
  groomParents,
  brideParents,
  ceremonyAt,
  venueName,
  lunarDate,
  guestName,
}: {
  groomName: string;
  brideName: string;
  groomParents?: string | null;
  brideParents?: string | null;
  /** ISO start of the wedding-day ceremony. */
  ceremonyAt: string;
  /** Where the ceremony is held, e.g. "Tư gia nhà trai". */
  venueName?: string;
  lunarDate: string;
  guestName?: string;
}) {
  const { weekday, day, month, year } = dateParts(ceremonyAt);
  const hasFamilies = !!(groomParents || brideParents);

  return (
    <article className="mx-auto max-w-4xl">
      <Reveal>
        <div
          className={`relative isolate overflow-hidden rounded-[2.5rem] border
            border-primary/15 bg-card px-6 py-12 text-center
            shadow-[0_30px_80px_-40px_rgb(154_27_30/0.35)] sm:px-14 sm:py-16`}
        >
          {/* gold hairline frame inset from the edge, as on printed cards */}
          <span
            aria-hidden
            className={`pointer-events-none absolute inset-3 rounded-[2rem]
              border border-gold/35 sm:inset-4`}
          />
          <Corners />
          <SongHyWatermark className="text-primary/[0.04]" />
          <Monogram
            groomName={groomName}
            brideName={brideName}
            className="mb-10 text-base"
          />
          {hasFamilies && (
            <div className="grid grid-cols-2 gap-6 sm:gap-12">
              <Family label="Nhà trai" parents={groomParents} />
              <Family label="Nhà gái" parents={brideParents} />
            </div>
          )}

          <p className="mt-10 font-serif text-2xl text-muted-foreground italic">
            Trân trọng báo tin lễ thành hôn của con chúng tôi
          </p>

          <Person role="Chú rể" name={groomName} />
          <span
            aria-hidden
            className="my-1 block font-serif text-5xl text-gold italic"
          >
            &amp;
          </span>
          <Person role="Cô dâu" name={brideName} />

          <dl className="mx-auto mt-12 grid max-w-xl grid-cols-2 gap-4">
            <Info label="Vào lúc">
              <span className="font-serif text-4xl font-light tabular-nums">
                {formatTime(ceremonyAt)}
              </span>
              <span className="block text-sm capitalize">{weekday}</span>
            </Info>
            <Info label="Ngày">
              <span className="font-serif text-4xl font-light tabular-nums">
                {day}.{month}
              </span>
              <span className="block text-sm tabular-nums">{year}</span>
            </Info>
            {venueName && (
              <Info label="Tại" className="col-span-2">
                <span className="font-serif text-2xl leading-tight">
                  {venueName}
                </span>
              </Info>
            )}
          </dl>
          <p className="mt-6 font-serif text-lg text-muted-foreground italic">
            Tức {lunarDate}
          </p>
        </div>
      </Reveal>

      {guestName && (
        <Reveal delay={0.15}>
          <div
            className={`mt-6 rounded-[2.5rem] bg-primary px-6 py-12 text-center
            text-primary-foreground shadow-[0_30px_80px_-40px_rgb(127_0_25/0.7)]
            sm:px-14`}
          >
            <p className="font-serif text-xl text-gold-light italic">
              Trân trọng kính mời
            </p>
            <p
              className={`mt-2 font-serif text-5xl leading-tight font-light
              sm:text-6xl`}
            >
              <RevealWords text={guestName} />
            </p>
            <p className="mt-3 text-primary-foreground/85">
              tới dự bữa tiệc chung vui cùng gia đình chúng tôi
            </p>
          </div>
        </Reveal>
      )}
    </article>
  );
}

function Family({
  label,
  parents,
}: {
  label: string;
  parents?: string | null;
}) {
  return (
    <div>
      <span className="font-serif text-lg text-gold italic">{label}</span>
      {/* "Ông X & Bà Y" reads as two lines, as on printed invitations */}
      <p className="mt-1 leading-snug font-medium">
        {(parents ?? '—').split(/\s*&\s*/).map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </p>
    </div>
  );
}

function Person({ role, name }: { role: string; name: string }) {
  return (
    <div className="mt-6 flex flex-col items-center">
      <span className="font-serif text-6xl leading-none font-light sm:text-7xl">
        <RevealWords text={name} />
      </span>
      <span className="mt-2 font-serif text-lg text-gold italic">{role}</span>
    </div>
  );
}

function Info({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-3xl bg-background/70 px-4 py-5 ${className ?? ''}`}
    >
      <dt className="font-serif text-lg text-gold italic">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}
