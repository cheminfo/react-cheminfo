import { expect, test } from 'vitest';

import { splitWritten } from '../index.ts';

test('a string or a blob is the content alone', () => {
  const blob = new Blob(['<svg/>'], { type: 'image/svg+xml' });

  expect(splitWritten('<svg/>')).toStrictEqual({ content: '<svg/>' });
  expect(splitWritten(blob)).toStrictEqual({ content: blob });
});

test('a content with a note keeps both', () => {
  expect(
    splitWritten({ content: 'a,b', note: 'The drawing is not kept.' }),
  ).toStrictEqual({ content: 'a,b', note: 'The drawing is not kept.' });
});
