import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { ImageResponse } from 'next/og';

import type { PublicInvitation, PublicWedding } from '@repo/types';
import { weddingStart } from '@repo/utils';

import { serverGet } from '../../_lib/api';
import { dateParts } from '../../_lib/format';

export const alt = 'Thiệp mời cưới';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const RED = '#9a1b1e';
const CREAM = '#fbf5ec';
const INK = '#3c3c43';
const GOLD = '#82632f';

// Cormorant with Vietnamese marks; listed in next.config's file tracing
const font = (file: string) =>
  readFile(join(process.cwd(), 'assets/fonts', file));

/** The link preview Zalo and Facebook show: the guest's name on the card. */
export default async function Image({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const [invitation, wedding, regular, italic] = await Promise.all([
    serverGet<PublicInvitation>(
      `/public/invitations/${encodeURIComponent(code)}`,
    ).catch(() => null),
    serverGet<PublicWedding>('/public/wedding').catch(() => null),
    font('CormorantGaramond-Medium.ttf'),
    font('CormorantGaramond-MediumItalic.ttf'),
  ]);
  const info = wedding?.info;
  const start = info ? weddingStart(info.weddingDate, wedding.events) : null;
  const date = start ? dateParts(start.toISOString()) : null;

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        padding: 28,
        background: RED,
        fontFamily: 'Cormorant',
      }}
    >
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: CREAM,
          borderRadius: 24,
          border: `2px solid ${GOLD}`,
          color: INK,
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 40, fontStyle: 'italic', color: GOLD }}>
          {invitation ? 'Trân trọng kính mời' : 'Thiệp mời cưới'}
        </div>
        {invitation && (
          <div
            style={{
              marginTop: 8,
              fontSize: 76,
              color: RED,
              maxWidth: 1000,
              lineHeight: 1.1,
            }}
          >
            {invitation.name}
          </div>
        )}
        <div
          style={{ marginTop: 28, width: 120, height: 2, background: GOLD }}
        />
        {info && (
          <div style={{ marginTop: 28, fontSize: 56, display: 'flex' }}>
            {info.groomName}
            <span
              style={{ margin: '0 22px', fontStyle: 'italic', color: GOLD }}
            >
              &
            </span>
            {info.brideName}
          </div>
        )}
        {date && (
          <div style={{ marginTop: 12, fontSize: 40, letterSpacing: 4 }}>
            {`${date.day} . ${date.month} . ${date.year}`}
          </div>
        )}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: 'Cormorant', data: regular, style: 'normal', weight: 500 },
        { name: 'Cormorant', data: italic, style: 'italic', weight: 500 },
      ],
    },
  );
}
