import { XSadd } from 'ml-xsadd';
import { expect, test } from 'vitest';

import { svgTagById } from '../svgMarkup.ts';

import { seededMarkup } from './seededMarkup.ts';
import { svgTagByIdReference, tagByIdPattern } from './svgMarkupReference.ts';

// Names and ids the markup is drawn around: the image site's picture, other
// names, a prefixed one, characters a pattern reads, two-byte and empty ones.
// An id holding `>` is left to svgMarkup.test.ts: the finder never finds it.
const NAMES = [
  'image',
  'img',
  'g',
  'svg:image',
  'image:files',
  'a.b',
  'x+(y)',
  '',
  'i',
  'feMergeNode',
];
const IDS = [
  'raster',
  '',
  'rasters',
  'a"b',
  'r.s*',
  '$&',
  'r-2',
  ' ',
  'Δ',
  String.raw`r\d`,
];

// What the seeded markup holds, counted once from the pattern's answers: tags
// found, found past another tag of the name, and ids written but not found.
const PICTURE_TALLY = { found: 1977, foundPastAnother: 1163, missedId: 1617 };
const ANY_TALLY = { found: 2886, foundPastAnother: 1629, missedId: 4046 };

test("the reference is the image site's pattern for its figure's picture", () => {
  expect(tagByIdPattern('image', 'raster').source).toBe(
    String.raw`<image\b[^>]*\bid="raster"[^>]*>`,
  );
});

test("seeded figures give the image site's picture tag as its pattern finds it", () => {
  const random = new XSadd(20261130).random;
  const markups: string[] = [];
  for (let index = 0; index < 4000; index++) {
    markups.push(
      seededMarkup(random, 'image', 'raster', Math.floor(random() * 80)),
    );
  }
  const reference = markups.map((svg) =>
    svgTagByIdReference(svg, 'image', 'raster'),
  );
  const current = markups.map((svg) => svgTagById(svg, 'image', 'raster'));

  expect(current).toStrictEqual(reference);
  expect(tally(markups, reference, 'image', 'raster')).toStrictEqual(
    PICTURE_TALLY,
  );
});

test('seeded markup gives the tag the pattern finds for any name and id', () => {
  const random = new XSadd(1130).random;
  const markups: string[] = [];
  const reference: Array<string | undefined> = [];
  const current: Array<string | undefined> = [];
  const counts = { found: 0, foundPastAnother: 0, missedId: 0 };
  for (const name of NAMES) {
    for (const id of IDS) {
      for (let index = 0; index < 80; index++) {
        const svg = seededMarkup(random, name, id, Math.floor(random() * 60));
        const found = svgTagByIdReference(svg, name, id);
        markups.push(svg);
        reference.push(found);
        current.push(svgTagById(svg, name, id));
        add(counts, tally([svg], [found], name, id));
      }
    }
  }

  expect(current).toStrictEqual(reference);
  expect(counts).toStrictEqual(ANY_TALLY);
});

// How many tags were found, how many of them past an earlier tag of the name,
// and how many markups wrote the id but had no tag found.
function tally(
  markups: readonly string[],
  found: ReadonlyArray<string | undefined>,
  name: string,
  id: string,
): typeof PICTURE_TALLY {
  const counts = { found: 0, foundPastAnother: 0, missedId: 0 };
  for (let index = 0; index < markups.length; index++) {
    const svg = markups[index] ?? '';
    const tag = found[index];
    if (tag === undefined) {
      if (svg.includes(`id="${id}"`)) counts.missedId++;
    } else {
      counts.found++;
      if (svg.indexOf(tag) !== svg.indexOf(`<${name}`)) {
        counts.foundPastAnother++;
      }
    }
  }
  return counts;
}

function add(counts: typeof PICTURE_TALLY, more: typeof PICTURE_TALLY): void {
  counts.found += more.found;
  counts.foundPastAnother += more.foundPastAnother;
  counts.missedId += more.missedId;
}
