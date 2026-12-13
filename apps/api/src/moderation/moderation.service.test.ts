import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseVerdict } from './moderation.service';

test('reads the verdict out of reasoning and prose', () => {
  assert.deepEqual(
    parseVerdict(
      '<think>{"approve": true}</think>Đây: {"approve": false, "reason": "Tục tĩu"} xong',
    ),
    { approve: false, reason: 'Tục tĩu' },
  );
});

test('a missing reason becomes empty', () => {
  assert.deepEqual(parseVerdict('{"approve": true}'), {
    approve: true,
    reason: '',
  });
});

test('throws without a boolean approve', () => {
  assert.throws(() => parseVerdict('{"approve": "yes"}'));
  assert.throws(() => parseVerdict('không có JSON'));
});
