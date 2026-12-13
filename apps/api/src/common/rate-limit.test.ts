import assert from 'node:assert/strict';
import { test } from 'node:test';

import { RateLimiter } from './rate-limit';

test('allows up to the limit per key and window', () => {
  const limiter = new RateLimiter(2, 60_000);
  assert.equal(limiter.hit('a', 0), true);
  assert.equal(limiter.hit('a', 1), true);
  assert.equal(limiter.hit('a', 2), false);
  assert.equal(limiter.hit('b', 2), true);
});

test('a new window starts fresh', () => {
  const limiter = new RateLimiter(1, 1_000);
  assert.equal(limiter.hit('a', 0), true);
  assert.equal(limiter.hit('a', 999), false);
  assert.equal(limiter.hit('a', 1_000), true);
});
