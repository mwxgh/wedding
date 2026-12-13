import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sniffImage } from './image-type';

test('recognises JPEG, PNG and WEBP by their bytes', () => {
  assert.equal(
    sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0]))?.mime,
    'image/jpeg',
  );
  assert.equal(
    sniffImage(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))
      ?.ext,
    'png',
  );
  assert.equal(
    sniffImage(Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1'))?.ext,
    'webp',
  );
});

test('rejects anything else, whatever it claims to be', () => {
  assert.equal(
    sniffImage(Buffer.from('<html><script>alert(1)</script>')),
    null,
  );
  assert.equal(sniffImage(Buffer.from([0xff, 0xd8])), null);
  assert.equal(sniffImage(Buffer.alloc(0)), null);
});
