'use client';

import { useEffect } from 'react';

import { clientFetch } from '../_lib/api';

/**
 * Tells the api a real guest opened their invitation. Done from the browser
 * because link previews (Zalo, Facebook) also load the page on the server.
 * The couple previewing a guest's link from the admin does not count.
 */
export function MarkOpened({ code }: { code: string }) {
  useEffect(() => {
    if (localStorage.getItem('wedding_admin_token')) return;
    clientFetch(`/public/invitations/${encodeURIComponent(code)}/opened`, {
      method: 'POST',
    }).catch(() => undefined);
  }, [code]);
  return null;
}
