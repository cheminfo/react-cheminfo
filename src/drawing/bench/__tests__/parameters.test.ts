import { expect, test } from 'vitest';

import {
  EMPTY_BENCH,
  addPiece,
  isParameterShown,
  keptValue,
  setPieceValue,
} from '../bench.ts';
import { readBench, readPart } from '../readBench.ts';
import { benchSetting, setBenchSetting } from '../settings.ts';
import type { Catalog, ParameterSpec } from '../types.ts';

type Kind = 'cell';

const SETTINGS: ParameterSpec[] = [
  {
    key: 'temperature',
    label: 'Temperature',
    unit: '°C',
    initial: 25,
    min: 0,
    max: 100,
    step: 1,
  },
  {
    key: 'mode',
    label: 'Mode',
    initial: 1,
    min: 0,
    max: 2,
    step: 1,
    choices: [
      { value: 0, label: 'Off' },
      { value: 1, label: 'Slow' },
      { value: 2, label: 'Fast' },
    ],
  },
];

const CATALOG: Catalog<Kind> = {
  cell: {
    name: 'cell',
    hint: 'A cell.',
    parameters: [
      {
        key: 'volume',
        label: 'Volume',
        initial: 100,
        min: 10,
        max: 500,
        step: 10,
      },
      {
        key: 'filled',
        label: 'Filled',
        initial: 50,
        min: 0,
        max: 500,
        step: 10,
        maxOf: (values) => values.volume ?? 500,
      },
      {
        key: 'rating',
        label: 'Rating',
        initial: 10,
        min: 1,
        max: 1000,
        step: 1,
        whenMissing: 1000,
      },
    ],
  },
};

test('a setting picked from a list keeps the nearest value of the list', () => {
  const mode = SETTINGS[1] as ParameterSpec;

  expect(keptValue(mode, 2)).toBe(2);
  expect(keptValue(mode, 1.4)).toBe(1);
  expect(keptValue(mode, 40)).toBe(2);
  expect(keptValue(mode, -7)).toBe(0);
});

test('a value bounded by another is kept within it, and brought back when that one shrinks', () => {
  const { bench, id } = addPiece(EMPTY_BENCH, 'cell', CATALOG.cell, {
    x: 0,
    y: 0,
  });
  const filled = setPieceValue(bench, CATALOG, id, 'filled', 400);

  expect(filled.pieces[0]?.values.filled).toBe(100);

  const roomy = setPieceValue(filled, CATALOG, id, 'volume', 300);

  expect(
    setPieceValue(roomy, CATALOG, id, 'filled', 250).pieces[0]?.values,
  ).toStrictEqual({ volume: 300, filled: 250, rating: 10 });

  const shrunk = setPieceValue(
    setPieceValue(roomy, CATALOG, id, 'filled', 250),
    CATALOG,
    id,
    'volume',
    120,
  );

  expect(shrunk.pieces[0]?.values).toStrictEqual({
    volume: 120,
    filled: 120,
    rating: 10,
  });
});

test('a piece read back takes the value a missing setting stands for, and bounds read as saved', () => {
  const read = readBench(
    {
      pieces: [
        {
          id: 'c1',
          kind: 'cell',
          x: 0,
          y: 0,
          values: { volume: 200, filled: 900 },
        },
        { id: 'c2', kind: 'cell', x: 5, y: 5, values: { rating: 3 } },
      ],
    },
    CATALOG,
  );

  expect(read?.pieces[0]?.values).toStrictEqual({
    volume: 200,
    filled: 200,
    rating: 1000,
  });
  expect(read?.pieces[1]?.values).toStrictEqual({
    volume: 100,
    filled: 50,
    rating: 3,
  });
});

test('the settings of the whole bench are set within their bounds and read back as declared', () => {
  const set = setBenchSetting(EMPTY_BENCH, SETTINGS, 'temperature', 250);

  expect(set.settings).toStrictEqual({ temperature: 100 });
  expect(setBenchSetting(set, SETTINGS, 'temperature', 100)).toBe(set);
  expect(setBenchSetting(set, SETTINGS, 'colour', 3)).toBe(set);
  expect(setBenchSetting(set, SETTINGS, 'mode', Number.NaN)).toBe(set);
  expect(benchSetting(set, SETTINGS, 'temperature')).toBe(100);
  expect(benchSetting(set, SETTINGS, 'mode')).toBe(1);
  expect(benchSetting(set, SETTINGS, 'colour')).toBe(0);

  const read = readBench(
    { pieces: [], settings: { temperature: -4, mode: 9, colour: 3 } },
    CATALOG,
    SETTINGS,
  );

  expect(read).toStrictEqual({
    pieces: [],
    settings: { temperature: 0, mode: 2 },
  });
  expect(
    readBench({ pieces: [], settings: { temperature: 20 } }, CATALOG),
  ).toStrictEqual({ pieces: [] });
});

test('a bench read back keeps its paper and where its grid lies, and drops one that names no size', () => {
  expect(
    readBench(
      { pieces: [], page: { width: 841.89, height: 595.28, x: -12.5, y: 3 } },
      CATALOG,
    ),
  ).toStrictEqual({
    pieces: [],
    page: { width: 841.89, height: 595.28, x: -12.5, y: 3 },
  });
  expect(
    readBench({ pieces: [], page: { width: 'wide', height: 300 } }, CATALOG),
  ).toStrictEqual({ pieces: [] });
});

test('a setting is listed unless the site hides it, or it applies under other values', () => {
  const deviation: ParameterSpec = {
    key: 'deviation',
    label: 'FM deviation',
    initial: 1000,
    min: 0,
    max: 100_000,
    step: 100,
    shownWhen: { key: 'modulation', values: [2] },
  };

  expect(isParameterShown(deviation, { modulation: 2 })).toBe(true);
  expect(isParameterShown(deviation, { modulation: 1 })).toBe(false);
  expect(isParameterShown(deviation, {})).toBe(false);
  expect(isParameterShown({ ...deviation, shownWhen: undefined }, {})).toBe(
    true,
  );

  const custom: ParameterSpec = {
    ...deviation,
    shownWhen: undefined,
    shown: (values) => values.glass === 0,
  };

  expect(isParameterShown(custom, { glass: 0 })).toBe(true);
  expect(isParameterShown(custom, { glass: 3 })).toBe(false);
});

test('the real part a piece stands for is read back whole, trimmed, with only the ratings that are positive', () => {
  expect(
    readPart({
      reference: '  BC547 ',
      maker: 'onsemi',
      package: 'TO-92',
      ratings: { voltage: 45, current: 0.1, power: -1, other: 4 },
    }),
  ).toStrictEqual({
    reference: 'BC547',
    maker: 'onsemi',
    package: 'TO-92',
    ratings: { voltage: 45, current: 0.1 },
  });
  expect(readPart({ reference: 'LM358' })).toStrictEqual({
    reference: 'LM358',
  });
  expect(readPart({ reference: ' ' })).toBeUndefined();
  expect(readPart({ reference: 'x'.repeat(81) })).toBeUndefined();
  expect(readPart('BC547')).toBeUndefined();

  const read = readBench(
    {
      pieces: [
        {
          id: 'c1',
          kind: 'cell',
          x: 0,
          y: 0,
          part: { reference: 'BC547', ratings: { voltage: 45 } },
        },
      ],
    },
    CATALOG,
  );

  expect(read?.pieces[0]?.part).toStrictEqual({
    reference: 'BC547',
    ratings: { voltage: 45 },
  });
});
