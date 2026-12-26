import assert from 'node:assert/strict';
import { test } from 'node:test';

import { googleCalendarUrl, icsFile } from './calendar.js';

const event = {
  id: 'e1',
  title: 'Tiệc Thành Hôn; nhà trai, Hà Nội',
  startAt: '2027-02-14T04:30:00.000Z',
  location: 'Thức Hóa, Giao Ninh, Ninh Bình',
};

test('Google link carries UTC times and a 3-hour default length', () => {
  const url = new URL(googleCalendarUrl(event));
  assert.equal(
    url.searchParams.get('dates'),
    '20270214T043000Z/20270214T073000Z',
  );
  assert.equal(url.searchParams.get('text'), event.title);
});

test('ics escapes text and folds long lines at 75 octets', () => {
  const ics = icsFile(
    { ...event, details: 'Thân mời '.repeat(30) },
    new Date('2027-01-01T00:00:00Z'),
  );
  assert.match(ics, /SUMMARY:Tiệc Thành Hôn\\; nhà trai\\, Hà Nội/);
  assert.match(ics, /DTSTART:20270214T043000Z/);
  for (const line of ics.split('\r\n'))
    assert.ok(new TextEncoder().encode(line).length <= 75, line);
  // unfolding gives the description back whole
  assert.match(
    ics.replace(/\r\n /g, ''),
    /DESCRIPTION:(Thân mời ){29}Thân mời /,
  );
});
