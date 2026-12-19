import { expect, test } from 'vitest';

import { latexText } from '../latexText.ts';
import { mathAccented } from '../mathAccents.ts';

function text(character: string): string {
  return character;
}

test('a mark no text accent draws is set in math, over the character as text', () => {
  const packages = new Set<string>();

  expect(latexText('\u039B\u0304 e\u20D7 1\u20D7', { packages })).toBe(
    String.raw`\ensuremath{\bar{\mbox{\textLambda{}}}} \ensuremath{\vec{\mbox{e}}} \ensuremath{\vec{\mbox{1}}}`,
  );
  expect(packages).toStrictEqual(new Set(['textgreek']));
});

test('a letter keeps its text accent, and takes a math one only for the rest', () => {
  expect(latexText('q\u0307 e\u0302\u20D7')).toBe(
    String.raw`\.{q} \ensuremath{\vec{\hat{\mbox{e}}}}`,
  );
});

test('a mark math has no accent for is kept and reported', () => {
  const unknown = new Set<string>();

  expect(latexText('\u03B1\u0309', { unknown })).toBe('\\textalpha{}\u0309');
  expect(unknown).toStrictEqual(new Set(['\u0309']));
});

test('a math accent needs a character the table writes, and marks it knows', () => {
  expect(mathAccented(' \u0301', text)).toBeUndefined();
  expect(mathAccented('\u2605\u0301', text)).toBeUndefined();
  expect(mathAccented('e', text)).toBeUndefined();
  expect(mathAccented('e\u0309', text)).toBeUndefined();
  expect(mathAccented('e\u0331', text)).toBe(
    String.raw`\ensuremath{\underline{\mbox{e}}}`,
  );
});

test('the script capitals, the upsilon symbol and the CJK angle brackets are written', () => {
  const packages = new Set<string>();

  expect(
    latexText('\u{1D49C} \u212C \u2133 \u03D2 \u3008x\u3009', { packages }),
  ).toBe(
    String.raw`\ensuremath{\mathcal{A}} \ensuremath{\mathcal{B}} \ensuremath{\mathcal{M}} \ensuremath{\Upsilon} \textlangle{}x\textrangle{}`,
  );
  expect(packages).toStrictEqual(new Set());
});
