import type {
  PublicGallery,
  PublicGuestbookEntry,
  PublicInvitation,
  PublicWedding,
} from '@repo/types';
import { SoundToggle } from '@repo/ui/components/sound-toggle';
import { formatLunarDate, weddingStart } from '@repo/utils';

import { serverGetOptional } from '../_lib/api';
import { dateParts } from '../_lib/format';
import { Announcement } from './Announcement';
import { Countdown } from './Countdown';
import { EventCard } from './EventCard';
import { Gallery } from './Gallery';
import { GiftBox } from './GiftBox';
import { GuestInfo, parseGuestInfo } from './GuestInfo';
import { Guestbook } from './Guestbook';
import { Hero } from './Hero';
import { MarkOpened } from './MarkOpened';
import { PhotoUpload } from './PhotoUpload';
import { Reveal } from './Reveal';
import { RsvpForm } from './RsvpForm';
import { WishWall } from './WishWall';
import {
  BACKDROPS,
  Backdrop,
  Container,
  Marquee,
  Section,
  SectionTitle,
} from './common';
import { SongHy } from './ornaments';

export async function WeddingPage({
  invitation,
}: {
  invitation?: PublicInvitation;
}) {
  const [wedding, guestbook, gallery] = await Promise.all([
    serverGetOptional<PublicWedding>('/public/wedding'),
    serverGetOptional<PublicGuestbookEntry[]>('/public/guestbook'),
    serverGetOptional<PublicGallery>('/public/photos'),
  ]);

  const info = wedding?.info;
  if (!info) {
    return (
      <Container
        data-theme="invite"
        className={`flex min-h-dvh flex-col items-center justify-center py-20
          text-center`}
      >
        <SongHy className="mb-5 text-5xl text-primary" />
        <h1 className="font-serif text-3xl font-medium tracking-tight">
          Website đang được chuẩn bị
        </h1>
        <p className="mt-3 max-w-md text-muted-foreground">
          Chưa có thông tin đám cưới, hoặc API chưa chạy. Hãy chạy{' '}
          <code className="rounded-md bg-muted px-1.5 py-0.5 text-sm">
            pnpm db:seed
          </code>{' '}
          hoặc cập nhật trong trang quản trị.
        </p>
      </Container>
    );
  }

  const events = invitation?.events ?? wedding.events;
  const photos = gallery?.photos ?? [];
  // the first event of the wedding day is "the" ceremony on the card
  const start = weddingStart(info.weddingDate, wedding.events);
  const ceremony = wedding.events.find(
    (e) => new Date(e.startAt).getTime() === start.getTime(),
  );
  const lunarDate = formatLunarDate(start);

  const { day, month, year } = dateParts(start.toISOString());
  const couple = `${info.groomName} & ${info.brideName}`;

  return (
    <div data-theme="invite" className="min-h-dvh bg-background">
      <main className="relative w-full overflow-x-clip">
        <SoundToggle src="/music/canon-in-d.mp3" />
        {invitation && <MarkOpened code={invitation.code} />}
        <Hero
          groomName={info.groomName}
          brideName={info.brideName}
          weddingDate={start.toISOString()}
          lunarDate={lunarDate}
          photo={photos[0]?.url}
          recipient={invitation?.name}
          cta={
            invitation && invitation.events.length > 0
              ? { href: '#rsvp', label: 'Xác nhận tham dự' }
              : { href: '#thiep-moi', label: 'Xem thiệp mời' }
          }
        />

        <Marquee
          items={[couple, `${day} . ${month} . ${year}`, 'Save the date']}
          className={`bg-primary py-4 font-serif text-2xl
            text-primary-foreground italic`}
        />

        {start.getTime() > Date.now() && (
          <Section id="dem-nguoc" dots>
            <SectionTitle script="Đếm ngược" title="Tới ngày chung đôi" />
            <Countdown target={start.toISOString()} />
          </Section>
        )}

        <Section id="thiep-moi" tint>
          <SectionTitle script="Báo hỷ" title="Thiệp mời" />
          <Announcement
            groomName={info.groomName}
            brideName={info.brideName}
            groomParents={info.groomParents}
            brideParents={info.brideParents}
            ceremonyAt={start.toISOString()}
            venueName={ceremony?.venueName}
            lunarDate={lunarDate}
            guestName={invitation?.name}
          />
        </Section>

        {events.length > 0 && (
          <Section id="lich-trinh">
            <SectionTitle script="Hôn lễ" title="Thời gian & địa điểm" />
            <ol className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
              {events.map((e, i) => (
                <li key={e.id}>
                  <Reveal delay={(i % 2) * 0.12} className="h-full">
                    <EventCard event={e} couple={info} />
                  </Reveal>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {info.guestInfo && parseGuestInfo(info.guestInfo).length > 0 && (
          <Section id="thong-tin" tint>
            <SectionTitle script="Lưu ý nhỏ" title="Thông tin cho khách" />
            <GuestInfo text={info.guestInfo} />
          </Section>
        )}

        {photos.length > 0 && (
          <Section>
            <SectionTitle script="Album" title="Khoảnh khắc của chúng mình" />
            <Gallery photos={photos} />
          </Section>
        )}

        {invitation && invitation.events.length > 0 && (
          <Section id="rsvp" tint dots>
            <SectionTitle script="Xác nhận tham dự" title="Bạn sẽ đến chứ?" />
            <Reveal>
              <RsvpForm invitation={invitation} />
            </Reveal>
          </Section>
        )}

        {invitation && (
          <Section>
            <SectionTitle script="Chia sẻ" title="Gửi ảnh của bạn" />
            <Reveal>
              <PhotoUpload invitationCode={invitation.code} />
            </Reveal>
          </Section>
        )}

        {wedding.giftChannels.length > 0 && invitation?.showGift !== false && (
          <Section tint>
            <SectionTitle script="Gửi yêu thương" title="Hộp mừng cưới" />
            <p
              className={`mx-auto -mt-6 mb-12 max-w-xl text-center text-pretty
              text-muted-foreground sm:-mt-10`}
            >
              Sự hiện diện của bạn là món quà lớn nhất với chúng mình. Nếu ở xa
              chưa thể đến chung vui, bạn có thể gửi chút yêu thương tại đây.
            </p>
            <Reveal>
              <GiftBox
                channels={wedding.giftChannels}
                defaultSide={invitation?.side}
                defaultName={invitation?.name}
                invitationCode={invitation?.code}
              />
            </Reveal>
          </Section>
        )}

        <Section id="loi-chuc" dots>
          <SectionTitle
            script="Sổ lưu bút"
            title="Lời chúc gửi đôi uyên ương"
          />
          <div
            className={`grid gap-14 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]
              lg:gap-12`}
          >
            <div className="lg:sticky lg:top-8 lg:self-start">
              <Reveal>
                <Guestbook
                  invitationCode={invitation?.code}
                  defaultName={invitation?.name}
                />
              </Reveal>
            </div>
            <WishWall initial={guestbook ?? []} />
          </div>
        </Section>

        <footer
          className={`relative isolate overflow-hidden bg-foreground pt-24 pb-12
            text-background`}
        >
          <Backdrop photo={BACKDROPS.footer} dark />
          <p className="text-center font-serif text-2xl text-gold-light italic">
            Hân hạnh được đón tiếp
          </p>
          <Marquee
            items={[couple]}
            className={`mt-8 font-serif text-[clamp(4rem,13vw,10rem)]
              leading-tight font-light`}
          />
          <Container>
            <div
              className={`mt-10 flex flex-col items-center gap-1 text-center
                text-sm text-background/70`}
            >
              <span className="font-serif text-2xl text-background tabular-nums">
                {day} . {month} . {year}
              </span>
              <span className="capitalize">{lunarDate}</span>
            </div>
          </Container>
        </footer>
      </main>
    </div>
  );
}
