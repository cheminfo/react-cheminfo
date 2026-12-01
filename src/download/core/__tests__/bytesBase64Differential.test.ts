import { XSadd } from 'ml-xsadd';
import { expect, test } from 'vitest';

import { bytesBase64, bytesDataUrl } from '../dataUrl.ts';

import { base64Reference } from './dataUrlReference.ts';
import {
  hasPlatformEncoder,
  seededBytes,
  withStandInEncoder,
  withoutPlatformEncoder,
} from './seededBytes.ts';

/** Every byte value, in order, in base64. */
const EVERY_BYTE =
  'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8gISIjJCUmJygpKissLS4vMDEyMzQ1Njc4OTo7PD0+P0BBQkNERUZHSElKS0xNTk9QUVJTVFVWV1hZWltcXV5fYGFiY2RlZmdoaWprbG1ub3BxcnN0dXZ3eHl6e3x9fn+AgYKDhIWGh4iJiouMjY6PkJGSk5SVlpeYmZqbnJ2en6ChoqOkpaanqKmqq6ytrq+wsbKztLW2t7i5uru8vb6/wMHCw8TFxsfIycrLzM3Oz9DR0tPU1dbX2Nna29zd3t/g4eLj5OXm5+jp6uvs7e7v8PHy8/T19vf4+fr7/P3+/w==';

// Every length to 300, so each remainder of a division by three a hundred
// times, then lengths around those a buffer is allocated in.
const LENGTHS = [
  ...Array.from({ length: 300 }, (_, index) => index),
  1000,
  4095,
  4096,
  4097,
  65_535,
  65_536,
  65_537,
  1_000_001,
];

// Views of a larger buffer, at an offset that is no multiple of four.
const VIEW_LENGTHS = [0, 1, 2, 3, 4, 5, 299, 4097];

// What the seeded bytes are written as, counted once from 0.152.1's answers:
// the texts, their characters, how many of them are `+` and `/`, and the texts
// ending in padding.
const TALLY = {
  texts: 332,
  characters: 1_691_084,
  plus: 26_295,
  slash: 26_361,
  padded: 224,
};

test('bytes are written in the standard alphabet, padded as base64 is', () => {
  const every = new Uint8Array(256);
  for (let index = 0; index < every.length; index++) every[index] = index;

  expect([
    bytesBase64(new Uint8Array()),
    bytesBase64(new Uint8Array([0xfb])),
    bytesBase64(new Uint8Array([0xff, 0xff])),
    bytesBase64(new Uint8Array([0xfb, 0xef, 0xbe])),
    bytesBase64(every),
  ]).toStrictEqual(['', '+w==', '//8=', '++++', EVERY_BYTE]);
});

test('seeded bytes of every length are written as 0.152.1 wrote them', () => {
  const inputs = seededInputs();
  const reference = inputs.map((bytes) => base64Reference(bytes));

  expect(inputs.map((bytes) => bytesBase64(bytes))).toStrictEqual(reference);
  expect(tally(reference)).toStrictEqual(TALLY);
});

test("without the platform's encoder, the table writes the same text", () => {
  const inputs = seededInputs().map((bytes) => withoutPlatformEncoder(bytes));

  expect(inputs.some((bytes) => 'toBase64' in bytes)).toBe(false);
  expect(inputs.map((bytes) => bytesBase64(bytes))).toStrictEqual(
    inputs.map((bytes) => base64Reference(bytes)),
  );
});

test("bytes go to the platform's encoder where there is one", () => {
  expect([
    bytesBase64(withStandInEncoder(new Uint8Array(5), 'by the platform')),
    bytesBase64(
      withStandInEncoder(new Uint8Array(10).subarray(2, 5), 'a view, too'),
    ),
    bytesDataUrl(withStandInEncoder(new Uint8Array(2), 'it'), 'image/png'),
  ]).toStrictEqual([
    'by the platform',
    'a view, too',
    'data:image/png;base64,it',
  ]);
});

test('a toBase64 that is no function is passed over for the table', () => {
  const bytes = new Uint8Array([0xfb, 0xff]);
  Object.defineProperty(bytes, 'toBase64', { value: 'not an encoder' });

  expect('toBase64' in bytes).toBe(true);
  expect(bytesBase64(bytes)).toBe('+/8=');
});

test('without the platform, bytes whose buffer was transferred are written as nothing', () => {
  const bytes = withoutPlatformEncoder(detachedBytes());

  expect(bytes).toHaveLength(0);
  expect(bytesBase64(bytes)).toBe('');
  expect(base64Reference(bytes)).toBe('');
});

test.runIf(hasPlatformEncoder())(
  'the platform refuses bytes whose buffer was transferred',
  () => {
    const bytes = detachedBytes();

    expect(() => bytesBase64(bytes)).toThrow(TypeError);
  },
);

// Seeded bytes of every length in LENGTHS, in arrays of their own, then views
// of VIEW_LENGTHS at offsets 1 to 3 of a buffer holding more bytes after them.
function seededInputs(): Uint8Array[] {
  const random = new XSadd(20261201);
  const inputs: Uint8Array[] = [];
  for (const length of LENGTHS) inputs.push(seededBytes(random, length));
  for (const length of VIEW_LENGTHS) {
    for (let offset = 1; offset <= 3; offset++) {
      const buffer = seededBytes(random, length + 7);
      inputs.push(buffer.subarray(offset, offset + length));
    }
  }
  return inputs;
}

function tally(texts: string[]): typeof TALLY {
  let characters = 0;
  let plus = 0;
  let slash = 0;
  let padded = 0;
  for (const text of texts) {
    characters += text.length;
    for (let index = 0; index < text.length; index++) {
      const character = text[index];
      if (character === '+') plus++;
      else if (character === '/') slash++;
    }
    if (text.endsWith('=')) padded++;
  }
  return { texts: texts.length, characters, plus, slash, padded };
}

// Bytes whose buffer was transferred away: empty from then on.
function detachedBytes(): Uint8Array {
  const bytes = new Uint8Array([1, 2, 3, 4]);
  structuredClone(bytes.buffer, { transfer: [bytes.buffer] });
  return bytes;
}
