import { expect, test } from 'vitest';

import { EMPTY_BENCH, freeId, isEmptyBench } from '../bench.ts';
import { readBench } from '../readBench.ts';
import {
  addTextBox,
  moveTextBox,
  removeTextBox,
  textBoxById,
  updateTextBox,
} from '../textBoxes.ts';
import type { Catalog } from '../types.ts';

const CATALOG: Catalog<'weight'> = {
  weight: { name: 'weight', hint: 'A weight.', parameters: [] },
};

test('a text box is written with an identifier of its own, its anchor rounded', () => {
  const first = addTextBox(EMPTY_BENCH, {
    x: 10.123,
    y: 20.456,
    text: 'Battery',
    chemical: false,
  });
  const second = addTextBox(first.bench, { x: 0, y: 0, text: 'Bulb' });

  expect(first.id).toBe('text1');
  expect(second.id).toBe('text2');
  expect(second.bench.texts).toStrictEqual([
    {
      type: 'text',
      id: 'text1',
      x: 10.12,
      y: 20.46,
      text: 'Battery',
      chemical: false,
    },
    { type: 'text', id: 'text2', x: 0, y: 0, text: 'Bulb' },
  ]);
  expect(freeId(second.bench, 'text')).toBe('text3');
  expect(isEmptyBench(second.bench)).toBe(false);
});

test('a text box is moved, changed and taken away, a bench left alone when nothing changes', () => {
  const { bench, id } = addTextBox(EMPTY_BENCH, { x: 0, y: 0, text: 'A' });

  expect(moveTextBox(bench, id, { x: 0.001, y: 0 })).toBe(bench);
  expect(
    textBoxById(moveTextBox(bench, id, { x: 40, y: -8 }), id),
  ).toMatchObject({
    x: 40,
    y: -8,
  });
  expect(
    textBoxById(
      updateTextBox(bench, id, (text) => ({ ...text, text: 'B' })),
      id,
    )?.text,
  ).toBe('B');
  expect(
    updateTextBox(bench, 'nothing', (text) => ({ ...text, text: 'C' })),
  ).toBe(bench);

  const removed = removeTextBox(bench, id);

  expect(removed.texts).toStrictEqual([]);
  expect(isEmptyBench(removed)).toBe(true);
  expect(removeTextBox(removed, id)).toBe(removed);
});

test('a bench read back keeps its text boxes and its paper, and drops what is not one', () => {
  const read = readBench(
    {
      pieces: [{ id: 'w1', kind: 'weight', x: 0, y: 0, angle: 0 }],
      texts: [
        { type: 'text', id: 't1', x: 5, y: 6, text: 'Load', align: 'left' },
        { type: 'text', id: 'w1', x: 0, y: 0, text: 'Same id as a piece' },
        { type: 'text', id: 't2', x: 0, y: 0, text: ' '.repeat(3) },
        { id: 't3', x: 'a', y: 0, text: 'No place' },
      ],
      page: { width: 841.89, height: 595.28, x: -20, y: -30 },
    },
    CATALOG,
  );

  expect(read?.texts).toStrictEqual([
    { type: 'text', id: 't1', x: 5, y: 6, text: 'Load', align: 'left' },
  ]);
  expect(read?.page).toStrictEqual({
    width: 841.89,
    height: 595.28,
    x: -20,
    y: -30,
  });
  expect(readBench({ pieces: [], page: 'A4' }, CATALOG)).toStrictEqual({
    pieces: [],
  });
});
