'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';

import { EnvelopeIntro } from '@repo/ui/components/envelope-intro';
import { requestSoundPlay } from '@repo/ui/components/sound-toggle';

import { dateParts } from '../_lib/format';
import { RevealWords } from './Reveal';
import { BACKDROPS, unsplash } from './common';
import { Monogram, SongHy } from './ornaments';

const EASE = [0.22, 1, 0.36, 1] as const;

export function Hero({
  groomName,
  brideName,
  weddingDate,
  lunarDate,
  photo,
  recipient,
  cta,
}: {
  groomName: string;
  brideName: string;
  /** ISO instant of the wedding day. */
  weddingDate: string;
  /** Lunar date as written on invitations, e.g. "ngày 15 tháng 8 năm Ất Tỵ". */
  lunarDate: string;
  /** Full-screen cover photo (falls back to a stock photo). */
  photo?: string;
  /** Guest name shown on the cover (personal invitation pages). */
  recipient?: string;
  /** The one call to action on the cover: an in-page anchor and its label. */
  cta: { href: `#${string}`; label: string };
}) {
  const reduce = !!useReducedMotion();
  // Load the photo in CORS mode: the WebGL album reuses this URL, and a cached
  // no-CORS copy would make its CORS check fail. Hosts without CORS headers
  // fail this load, so retry once as a plain image.
  const [corsPhoto, setCorsPhoto] = useState(true);
  const img = useRef<HTMLImageElement>(null);
  // The server-rendered image can fail before hydration, when onError is not
  // attached yet: check once after mount and fall back the same way
  useEffect(() => {
    const el = img.current;
    if (el?.complete && el.naturalWidth === 0) setCorsPhoto(false);
  }, []);
  const [opened, setOpened] = useState(false);
  const onOpened = useCallback(() => setOpened(true), []);

  // Parallax while the cover scrolls away: photo sinks, words rise and fade
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });
  const photoY = useTransform(scrollYProgress, [0, 1], ['0%', '30%']);
  const textY = useTransform(scrollYProgress, [0, 1], ['0%', '-40%']);
  const fade = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  // The cover opens by itself, so there is no tap to start the music.
  // Browsers only allow audio after a gesture: start it on the guest's first
  // tap, click or key press instead (SoundToggle respects a saved mute).
  useEffect(() => {
    const events = ['pointerdown', 'keydown', 'touchend'] as const;
    const start = (e: Event) => {
      // A tap on the music button is handled by the button itself; starting
      // here too would make its click pause the music right away.
      if ((e.target as Element | null)?.closest?.('[data-sound-toggle]')) {
        return;
      }
      requestSoundPlay();
      events.forEach((e) => window.removeEventListener(e, start));
    };
    events.forEach((e) => window.addEventListener(e, start));
    return () => events.forEach((e) => window.removeEventListener(e, start));
  }, []);

  const { weekday, day, month, year } = dateParts(weddingDate);
  const show = opened || reduce;
  const fadeIn = (delay: number) => ({
    initial: { opacity: 0, y: 12 },
    animate: show ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: 0.8, delay: reduce ? 0 : delay, ease: EASE },
  });

  return (
    <header
      ref={ref}
      className={`relative isolate h-svh min-h-[36rem] overflow-hidden
        bg-primary text-background`}
    >
      {/* the photo sits in a red card frame, like the face of a printed invitation */}
      <div
        className={`absolute inset-2.5 -z-10 overflow-hidden rounded-[1.75rem]
          bg-foreground sm:inset-4 sm:rounded-[2.25rem]`}
      >
        <motion.div
          className="absolute inset-0"
          style={reduce ? undefined : { y: photoY }}
        >
          <motion.img
            key={corsPhoto ? 'cors' : 'plain'}
            ref={img}
            // no album photo yet: a stock photo keeps the cover from being empty
            src={photo ?? unsplash(BACKDROPS.hero, 1800)}
            crossOrigin={corsPhoto ? 'anonymous' : undefined}
            onError={() => setCorsPhoto(false)}
            // the likely LCP image of the page
            fetchPriority="high"
            decoding="async"
            alt={photo ? `Ảnh cưới của ${groomName} và ${brideName}` : ''}
            className="size-full object-cover"
            initial={false}
            animate={{
              scale: show ? 1 : 1.12,
              filter: show ? 'blur(0px)' : 'blur(12px)',
            }}
            transition={{ duration: reduce ? 0 : 2.8, ease: EASE }}
          />
          <div
            aria-hidden
            className={`absolute inset-0 bg-gradient-to-b from-foreground/40
              via-foreground/20 to-foreground/85`}
          />
        </motion.div>
        <span
          aria-hidden
          className={`absolute inset-3 rounded-[1.4rem] border
            border-gold-light/45 sm:inset-5 sm:rounded-[1.75rem]`}
        />
      </div>

      <motion.div
        // phones: room at the bottom so the wish popup never covers the button
        className={`flex h-full flex-col items-center justify-between px-5 pt-8
          pb-32 text-center sm:px-8 sm:pb-10 lg:pb-14`}
        style={reduce ? undefined : { y: textY, opacity: fade }}
      >
        <motion.div
          {...fadeIn(0)}
          className="mt-4 flex flex-col items-center gap-4"
        >
          <Monogram groomName={groomName} brideName={brideName} />
          <motion.p
            {...fadeIn(0.2)}
            className={`rounded-full border border-white/30 bg-white/10 px-5
              py-2 font-serif text-lg italic backdrop-blur-md`}
          >
            {recipient ? `Thân mời ${recipient}` : 'Save the date'}
          </motion.p>
        </motion.div>

        <div className="flex flex-col items-center">
          <div
            role="heading"
            aria-level={1}
            aria-label={`${groomName} và ${brideName}`}
            className={`font-serif text-[clamp(3.5rem,12vw,9.5rem)]
              leading-[0.95] font-light`}
          >
            <span aria-hidden className="block">
              <RevealWords text={groomName} play={show} delay={0.2} />
            </span>
            <span
              aria-hidden
              className="block text-[0.6em] text-gold-light italic"
            >
              <RevealWords text="&" play={show} delay={0.45} />
            </span>
            <span aria-hidden className="block">
              <RevealWords text={brideName} play={show} delay={0.6} />
            </span>
          </div>

          <motion.div
            {...fadeIn(1.1)}
            className="mt-8 flex flex-col items-center"
          >
            <p
              className={`flex items-center gap-4 font-serif text-2xl
                sm:text-3xl`}
            >
              <span aria-hidden className="h-px w-10 bg-white/50" />
              <span className="tabular-nums">
                {day} . {month} . {year}
              </span>
              <span aria-hidden className="h-px w-10 bg-white/50" />
            </p>
            <p className="mt-2 text-sm text-white/80">
              <span className="capitalize">{weekday}</span> · Tức {lunarDate}
            </p>
          </motion.div>

          <motion.div {...fadeIn(1.5)} className="mt-10">
            {/* a pressed-paper red button: light top edge, gold hairline */}
            <a
              href={cta.href}
              className={`inline-flex h-12 items-center rounded-full border
                border-gold-light/50 bg-primary px-7 text-base font-medium
                text-primary-foreground
                shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_10px_24px_-10px_rgb(0_0_0/0.6)]
                transition-transform hover:-translate-y-0.5 focus-visible:ring-2
                focus-visible:ring-white focus-visible:outline-none
                active:translate-y-0 motion-reduce:transition-none`}
            >
              {cta.label}
            </a>
          </motion.div>
        </div>
      </motion.div>

      <EnvelopeIntro
        onOpenStart={requestSoundPlay}
        onOpened={onOpened}
        autoOpenAfter={1200}
        rememberKey="invite-cover-opened"
        seal={<SongHy />}
        greeting={recipient ? 'Thân mời' : undefined}
        recipient={recipient}
        card={
          <>
            <p className="font-serif text-4xl leading-tight font-light">
              {groomName}
              <span className="block text-gold italic">&amp;</span>
              {brideName}
            </p>
            <p
              className={`mt-3 font-serif text-lg text-muted-foreground italic
              tabular-nums`}
            >
              {day}.{month}.{year}
            </p>
          </>
        }
      />
    </header>
  );
}
