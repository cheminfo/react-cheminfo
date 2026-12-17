import { expect, test } from 'vitest';

import { symbolParts } from '../symbol.ts';

test('a Mulliken symbol splits into a letter and what is set below it', () => {
  expect(symbolParts('A1')).toStrictEqual({
    letter: 'A',
    subscript: '1',
    primes: '',
  });
  expect(symbolParts('T2g')).toStrictEqual({
    letter: 'T',
    subscript: '2g',
    primes: '',
  });
  expect(symbolParts('E')).toStrictEqual({
    letter: 'E',
    subscript: '',
    primes: '',
  });
});

test('a prime stays on the line, and the rest still drops', () => {
  expect(symbolParts('A1′')).toStrictEqual({
    letter: 'A',
    subscript: '1',
    primes: '′',
  });
  expect(symbolParts("E''")).toStrictEqual({
    letter: 'E',
    subscript: '',
    primes: "''",
  });
});

test('a Schoenflies symbol goes through the same split', () => {
  expect(symbolParts('C2v')).toStrictEqual({
    letter: 'C',
    subscript: '2v',
    primes: '',
  });
  expect(symbolParts('D∞h')).toStrictEqual({
    letter: 'D',
    subscript: '∞h',
    primes: '',
  });
});
