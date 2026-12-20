import { expect, test } from 'vitest';

import {
  CurveReader,
  MAX_LINK_POINTS,
  writeCurve,
  writeNumber,
} from '../curveBytes.ts';

const CURVE = {
  length: 1000,
  low: -2.5,
  step: 0.25,
  whole: false,
  indexes: [0, 3, 500, 999],
  heights: [4, 3, 1_000_000, 0],
};

test('the points of a curve come back as they were written', () => {
  const bytes: number[] = [];
  const header = writeCurve(CURVE, bytes);

  expect(header).toStrictEqual([1000, -2.5, 0.25, 0, 4]);
  expect(
    new CurveReader(Uint8Array.from(bytes)).readCurve(header),
  ).toStrictEqual(CURVE);
});

test('a whole number takes a byte per seven bits, past 32 bits too', () => {
  const bytes: number[] = [];
  writeNumber(127, bytes);
  writeNumber(300, bytes);
  writeNumber(2 ** 40, bytes);
  const reader = new CurveReader(Uint8Array.from(bytes));

  expect(bytes).toHaveLength(1 + 2 + 6);
  expect([
    reader.readNumber(),
    reader.readNumber(),
    reader.readNumber(),
  ]).toStrictEqual([127, 300, 2 ** 40]);
  expect(() => reader.readNumber()).toThrow('The link ends too early.');
});

test('bytes and headers made by hand are refused', () => {
  const bytes: number[] = [];
  const header = writeCurve(CURVE, bytes);
  const read = (given: unknown, from = bytes) =>
    new CurveReader(Uint8Array.from(from)).readCurve(given);

  expect(() => read([...header.slice(0, 4), 1001])).toThrow(
    'The link holds a curve that does not read.',
  );
  expect(() => read('curve')).toThrow(
    'The link holds a curve that does not read.',
  );
  expect(() => read([900, ...header.slice(1)])).toThrow(
    'The link holds a curve with points out of place.',
  );
  expect(() => read([MAX_LINK_POINTS + 1, ...header.slice(1)])).toThrow(
    'The link holds more points than allowed.',
  );
  expect(() => read(header, bytes.slice(0, 4))).toThrow(
    'The link ends too early.',
  );
  expect(() => read(header, new Array<number>(20).fill(255))).toThrow(
    'The link holds a number too large.',
  );
});
