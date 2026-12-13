'use client';

import { useEffect, useRef, useState } from 'react';

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';

import { cn } from '@repo/ui/lib/utils';

import { BACKDROPS, Backdrop, SectionTitle } from './common';

const CHAPTERS = [
  {
    title: 'Gặp gỡ',
    text: 'Ngày ấy, giữa bao nhiêu người qua lại, anh lại nhìn thấy em. Một nụ cười rất khẽ — và mọi thứ bắt đầu từ đó.',
  },
  {
    title: 'Thương nhau',
    text: 'Những buổi chiều đi dạo chẳng cần lý do, những tin nhắn chúc ngủ ngon, những lần nắm tay còn vụng về. Tình yêu đến nhẹ nhàng như thế.',
  },
  {
    title: 'Giận hờn',
    text: 'Rồi cũng có những ngày em giận, quay lưng chẳng nói một lời. Anh vụng về, chỉ biết đứng đó với một bông hoa, chờ em quay lại.',
  },
  {
    title: 'Nước mắt',
    text: 'Em đã khóc trong một chiều mưa. Và anh quay lại — che cho em một chiếc ô, đứng bên em cho đến khi trời tạnh.',
  },
  {
    title: 'Về chung một nhà',
    text: 'Đi qua giận hờn, qua nước mắt, cuối cùng chúng mình vẫn chọn nhau. Và hôm nay, chúng mình về chung một nhà.',
  },
];

/**
 * The couple's story on a dark band. The section pins to the screen and its
 * chapters slide sideways as the guest scrolls down; under reduced motion it
 * is a plain vertical list.
 */
export function Story({ intro }: { intro?: string | null }) {
  const reduce = !!useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLOListElement>(null);
  // how far the track must slide so its last card ends at the screen edge
  const [distance, setDistance] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el || reduce) return;
    const measure = () =>
      setDistance(Math.max(0, el.scrollWidth - window.innerWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [reduce]);

  const { scrollYProgress } = useScroll({
    target: section,
    offset: ['start start', 'end end'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const x = useTransform(smooth, (v) => -v * distance);

  const cards = [...(intro ? [{ title: '', text: intro }] : []), ...CHAPTERS];

  return (
    <section
      ref={section}
      className="relative isolate bg-foreground text-background"
      // vertical room to scroll through the sideways distance
      style={reduce ? undefined : { height: `calc(100svh + ${distance}px)` }}
    >
      <Backdrop photo={BACKDROPS.story} dark />
      <div
        className={cn(
          'flex flex-col justify-center overflow-hidden py-10 sm:py-24',
          !reduce && 'sticky top-0 h-svh',
        )}
      >
        <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
          <SectionTitle
            script="Chuyện tình yêu"
            title="Hành trình của chúng mình"
            dark
          />
        </div>

        <motion.ol
          ref={track}
          style={reduce ? undefined : { x }}
          className={cn(
            `flex gap-5 px-5 sm:gap-8 sm:px-8
            lg:px-[max(2rem,calc(50vw-36rem))]`,
            reduce ? 'flex-col' : 'w-max',
          )}
        >
          {cards.map((c, i) => (
            <li
              key={i}
              className={cn(
                `flex flex-col rounded-[2rem] border border-white/15
                bg-white/[0.07] p-7 backdrop-blur-xl sm:p-9`,
                !reduce && 'w-[78vw] shrink-0 sm:w-[46vw] lg:w-[30rem]',
              )}
            >
              {c.title ? (
                <>
                  <span
                    className={`font-serif text-7xl leading-none font-light
                      text-gold-light italic tabular-nums sm:text-8xl`}
                  >
                    {String(i + (intro ? 0 : 1)).padStart(2, '0')}
                  </span>
                  <h3
                    className={`mt-6 font-serif text-3xl tracking-tight
                      sm:text-4xl`}
                  >
                    {c.title}
                  </h3>
                  <p className="mt-3 leading-relaxed text-background/75">
                    {c.text}
                  </p>
                </>
              ) : (
                <blockquote
                  className={`font-serif text-3xl leading-snug
                    whitespace-pre-line italic sm:text-4xl`}
                >
                  {c.text}
                </blockquote>
              )}
            </li>
          ))}
        </motion.ol>

        {!reduce && (
          <div className="mx-auto mt-12 w-full max-w-6xl px-5 sm:px-8">
            <div className="h-px bg-background/20">
              <motion.div
                className="h-px origin-left rounded-full bg-gold-light"
                style={{ scaleX: smooth }}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
