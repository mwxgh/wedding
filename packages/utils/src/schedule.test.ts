import assert from 'node:assert/strict';
import { test } from 'node:test';

import { eventTimes, eventTiming } from './schedule.js';

test('an event ending after midnight ends the next day, in Vietnam time', () => {
  const { startAt, endAt } = eventTimes('2027-01-10', {
    dayOffset: -1,
    startTime: '18:00',
    endTime: '01:00',
  });
  assert.equal(startAt.toISOString(), '2027-01-09T11:00:00.000Z');
  assert.equal(endAt?.toISOString(), '2027-01-09T18:00:00.000Z');
});

test('eventTiming reverses eventTimes', () => {
  const timing = { dayOffset: -1, startTime: '18:00', endTime: '01:00' };
  const times = eventTimes('2027-01-10', timing);
  assert.deepEqual(eventTiming('2027-01-10T00:00:00+07:00', times), timing);
});
