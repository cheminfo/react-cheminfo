import { expect, test } from 'vitest';

import { freeId } from '../bench.ts';
import { groupItems, itemIds, removeItems, ungroupItems } from '../groups.ts';
import { readBench } from '../readBench.ts';
import type { Bench, Catalog } from '../types.ts';

type Kind = 'weight';

const CATALOG: Catalog<Kind> = {
  weight: { name: 'weight', hint: 'A weight.', parameters: [] },
};

const BENCH: Bench<Kind> = {
  pieces: [
    { id: 'weight1', kind: 'weight', x: 0, y: 0, angle: 0, values: {} },
    { id: 'weight2', kind: 'weight', x: 50, y: 0, angle: 0, values: {} },
    { id: 'weight3', kind: 'weight', x: 100, y: 0, angle: 0, values: {} },
  ],
  texts: [{ type: 'text', id: 't1', x: 10, y: 10, text: 'A' }],
};

test('every item of a bench, pieces first and captions last', () => {
  expect(itemIds(BENCH)).toStrictEqual(['weight1', 'weight2', 'weight3', 't1']);
});

test('a group is named as no item is, and taken apart again', () => {
  const grouped = groupItems(BENCH, ['weight1', 't1']);

  expect(grouped?.groups).toStrictEqual([
    { id: 'group1', members: ['weight1', 't1'] },
  ]);
  expect(groupItems(BENCH, ['weight1'])).toBeUndefined();
  expect(freeId(grouped as Bench<Kind>, 'group')).toBe('group2');

  const ungrouped = ungroupItems(grouped as Bench<Kind>, ['t1']);

  expect(ungrouped).toStrictEqual(BENCH);
  expect(ungroupItems(BENCH, ['weight1'])).toBeUndefined();
});

test('taking items away dissolves a group left with one member', () => {
  const grouped = groupItems(BENCH, ['weight1', 'weight2']) as Bench<Kind>;
  const removed = removeItems(grouped, ['weight2', 't1']);

  expect(removed).toStrictEqual({
    pieces: [BENCH.pieces[0], BENCH.pieces[2]],
  });
  expect(removeItems(BENCH, ['nothing'])).toBe(BENCH);
});

test('a bench read back keeps the groups of the items it holds', () => {
  const read = readBench(
    {
      pieces: BENCH.pieces,
      groups: [
        { id: 'group1', members: ['weight1', 'weight2'] },
        { id: 'group2', members: ['weight3', 'lost'] },
      ],
    },
    CATALOG,
  );

  expect(read?.groups).toStrictEqual([
    { id: 'group1', members: ['weight1', 'weight2'] },
  ]);
});
