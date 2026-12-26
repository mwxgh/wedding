import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

import type { PublicInvitation } from '@repo/types';

import { WeddingPage } from '../../_components/WeddingPage';
import { serverGet } from '../../_lib/api';

/**
 * Title and preview per guest. The site's own address (from the proxy's
 * headers) makes the preview image URL absolute, as Zalo and Facebook need.
 */
export async function generateMetadata({
  params,
}: PageProps<'/i/[code]'>): Promise<Metadata> {
  const { code } = await params;
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? 'http';
  const invitation = await serverGet<PublicInvitation>(
    `/public/invitations/${encodeURIComponent(code)}`,
  ).catch(() => null);
  return {
    metadataBase: new URL(`${proto}://${host}`),
    title: invitation ? `Thân mời ${invitation.name}` : 'Thiệp mời cưới',
    robots: { index: false },
  };
}

export default async function InvitationPage({
  params,
}: PageProps<'/i/[code]'>) {
  const { code } = await params;
  const invitation = await serverGet<PublicInvitation>(
    `/public/invitations/${encodeURIComponent(code)}`,
  );
  if (!invitation) notFound();
  return <WeddingPage invitation={invitation} />;
}
