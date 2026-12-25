import type { Metadata, Viewport } from 'next';
import { connection } from 'next/server';

import type { PublicWedding } from '@repo/types';

import { CheckinCamera } from '../_components/CheckinCamera';
import { serverGetOptional } from '../_lib/api';

export const metadata: Metadata = {
  title: 'Check-in đám cưới',
  description: 'Chụp một tấm ảnh và gửi lời chúc tới cô dâu chú rể',
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: '#141012' };

export default async function CheckinPage() {
  await connection();
  const wedding = await serverGetOptional<PublicWedding>('/public/wedding');
  const info = wedding?.info;
  return (
    <CheckinCamera
      couple={info ? `${info.groomName} & ${info.brideName}` : undefined}
    />
  );
}
