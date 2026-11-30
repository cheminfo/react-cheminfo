import { XSadd } from 'ml-xsadd';
import { expect, test } from 'vitest';

import { unescapeXml as drawingUnescapeXml } from '../../../drawing/render/markup.ts';
import { unescapeXml } from '../../../share/core/escape.ts';
import { svgAttribute } from '../svgMarkup.ts';

import { seededMarkup, seededText } from './seededMarkup.ts';
import {
  svgAttributeReference,
  unescapeXmlReference,
} from './svgMarkupReference.ts';

/** What a reader gave: its value, or the error it threw. */
type Outcome = { value: string | undefined } | { error: string };

const ATTRIBUTES = [
  'id',
  'href',
  'xlink:href',
  'width',
  'height',
  'data-id',
  'x',
  'title',
];

// What the seeded texts and tags hold, counted once from 0.152.1's answers:
// texts without an `&`, texts an entity changed, readings that threw; values
// found, those written with an `&`, and readings that threw.
const TEXT_TALLY = { withoutAmpersand: 440, changed: 3780, thrown: 1602 };
const TAG_TALLY = { found: 7051, withAmpersand: 4608, thrown: 607 };

test('the drawing reads XML text with the one reader', () => {
  expect(drawingUnescapeXml).toBe(unescapeXml);
});

test('seeded texts read back as 0.152.1 read them, failures included', () => {
  const random = new XSadd(20261130).random;
  const texts: string[] = [];
  for (let index = 0; index < 6000; index++) {
    texts.push(seededText(random, Math.floor(random() * 30)));
  }
  const reference = texts.map((text) =>
    outcomeOf(() => unescapeXmlReference(text)),
  );
  const current = texts.map((text) => outcomeOf(() => unescapeXml(text)));

  expect(current).toStrictEqual(reference);
  expect(tallyTexts(texts, reference)).toStrictEqual(TEXT_TALLY);
});

test('text without an entity comes back as it is, the longest included', () => {
  const picture = `data:image/png;base64,${'iVBORw0KGgo+/9z'.repeat(400_000)}`;
  const values = ['', ' ', 'plain', '#x41;', 'amp;', 'nm² – Δ 😀', picture];
  const current = values.map((value) => unescapeXml(value));

  expect(current).toStrictEqual(values);
  expect(current.map((value) => value.length)).toStrictEqual([
    0, 1, 5, 5, 4, 10, 6_000_022,
  ]);
});

test('a reference past the last code point throws, as it did', () => {
  for (const text of ['&#x110000;', 'a &#1114112; b']) {
    expect(outcomeOf(() => unescapeXml(text))).toStrictEqual(
      outcomeOf(() => unescapeXmlReference(text)),
    );
    expect(() => unescapeXml(text)).toThrow(RangeError);
  }

  expect(unescapeXml('&#x10FFFF;&#1114111;')).toBe('\u{10FFFF}\u{10FFFF}');
});

test('seeded tags give the attribute values 0.152.1 read from them', () => {
  const random = new XSadd(1130).random;
  const reference: Outcome[] = [];
  const current: Outcome[] = [];
  const written: Array<string | undefined> = [];
  for (let index = 0; index < 3000; index++) {
    const tag = seededTag(random);
    for (const name of ATTRIBUTES) {
      reference.push(outcomeOf(() => svgAttributeReference(tag, name)));
      current.push(outcomeOf(() => svgAttribute(tag, name)));
      written.push(writtenValue(tag, name));
    }
  }

  expect(current).toStrictEqual(reference);
  expect(tallyTags(reference, written)).toStrictEqual(TAG_TALLY);
});

// A tag of the image site's picture, its attributes in either quotes and in
// any order, their values text with entities, around seeded markup.
function seededTag(random: () => number): string {
  let tag = `<image${seededMarkup(random, 'image', 'raster', Math.floor(random() * 8))}`;
  for (let index = Math.floor(random() * 6); index > 0; index--) {
    const name = ATTRIBUTES[Math.floor(random() * ATTRIBUTES.length)] ?? 'id';
    const quote = random() < 0.7 ? '"' : "'";
    const space = random() < 0.8 ? ' ' : '\n';
    const equals = random() < 0.8 ? '=' : ' = ';
    const value = seededText(random, Math.floor(random() * 12));
    tag += `${space}${name}${equals}${quote}${value}${quote}`;
  }
  return `${tag}${random() < 0.5 ? '/>' : '>'}`;
}

function outcomeOf(read: () => string | undefined): Outcome {
  try {
    return { value: read() };
  } catch (error) {
    return { error: String(error) };
  }
}

function tallyTexts(
  texts: readonly string[],
  outcomes: readonly Outcome[],
): typeof TEXT_TALLY {
  const counts = { withoutAmpersand: 0, changed: 0, thrown: 0 };
  for (let index = 0; index < texts.length; index++) {
    const text = texts[index] ?? '';
    const outcome = outcomes[index];
    if (!text.includes('&')) counts.withoutAmpersand++;
    if (outcome === undefined || 'error' in outcome) counts.thrown++;
    else if (outcome.value !== text) counts.changed++;
  }
  return counts;
}

function tallyTags(
  outcomes: readonly Outcome[],
  written: ReadonlyArray<string | undefined>,
): typeof TAG_TALLY {
  const counts = { found: 0, withAmpersand: 0, thrown: 0 };
  for (let index = 0; index < outcomes.length; index++) {
    const outcome = outcomes[index];
    if (outcome === undefined || 'error' in outcome) counts.thrown++;
    else if (outcome.value !== undefined) counts.found++;
    if (written[index]?.includes('&')) counts.withAmpersand++;
  }
  return counts;
}

// The value as the tag writes it, its entities left in: the pattern of
// svgAttribute without the reading of its entities.
function writtenValue(tag: string, name: string): string | undefined {
  const groups = new RegExp(
    String.raw`\s${name}\s*=\s*(?:"(?<double>[^"]*)"|'(?<single>[^']*)')`,
  ).exec(tag)?.groups;
  return groups?.double ?? groups?.single;
}
