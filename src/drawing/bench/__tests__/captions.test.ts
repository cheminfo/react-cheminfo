import { expect, test } from 'vitest';

import { EMPTY_BENCH, addPiece, freeId, isEmptyBench } from '../bench.ts';
import {
  addCaption,
  captionById,
  captionsOf,
  moveCaption,
  removeCaption,
  updateCaption,
} from '../captions.ts';
import { readBench } from '../readBench.ts';
import type { Catalog } from '../types.ts';

type Kind = 't';

// A kind named like the captions' prefix, so a clash would show.
const CATALOG: Catalog<Kind> = {
  t: { name: 'tee', hint: 'A tee.', parameters: [] },
};

test('a caption is written under a name no piece carries, and makes the bench not empty', () => {
  const withPiece = addPiece(EMPTY_BENCH, 't', CATALOG.t, { x: 0, y: 0 });
  const written = addCaption(withPiece.bench, { x: 10.004, y: 20 }, 'Focus', {
    chemical: false,
  });

  expect(withPiece.id).toBe('t1');
  expect(written.id).toBe('t2');
  expect(captionsOf(written.bench)).toStrictEqual([
    { type: 'text', id: 't2', x: 10, y: 20, text: 'Focus', chemical: false },
  ]);
  expect(written.bench.pieces).toBe(withPiece.bench.pieces);
  expect(isEmptyBench(addCaption(EMPTY_BENCH, { x: 0, y: 0 }, 'F').bench)).toBe(
    false,
  );
  expect(freeId(written.bench, 't')).toBe('t3');
});

test('empty words write nothing', () => {
  const written = addCaption(EMPTY_BENCH, { x: 0, y: 0 }, ' '.repeat(3));

  expect(written.id).toBeNull();
  expect(written.bench).toBe(EMPTY_BENCH);
});

test('a caption is changed, moved, and taken away when emptied or removed', () => {
  const written = addCaption(EMPTY_BENCH, { x: 0, y: 0 }, 'Focus');
  const { bench } = written;
  const id = written.id as string;

  const changed = updateCaption(bench, id, { text: 'Image', align: 'left' });

  expect(captionById(changed, id)).toStrictEqual({
    type: 'text',
    id,
    x: 0,
    y: 0,
    text: 'Image',
    align: 'left',
  });

  const moved = moveCaption(changed, id, { x: 31.256, y: -4 });

  expect(captionById(moved, id)?.x).toBe(31.26);
  expect(captionById(moved, id)?.y).toBe(-4);

  expect(updateCaption(bench, id, { text: '' })).toStrictEqual({ pieces: [] });
  expect(removeCaption(moved, id)).toStrictEqual({ pieces: [] });
  expect(removeCaption(moved, 'nowhere')).toBe(moved);
});

test('the last caption taken away leaves the paper on the bench', () => {
  const page = { width: 500, height: 300, x: -10, y: 20 };
  const written = addCaption({ pieces: [], page }, { x: 0, y: 0 }, 'Focus');
  const id = written.id as string;

  expect(removeCaption(written.bench, id)).toStrictEqual({ pieces: [], page });
});

test('captions are read back as the family writes them, a name carried twice dropped', () => {
  const read = readBench(
    {
      pieces: [{ id: 't1', kind: 't', x: 1, y: 2, angle: 0, values: {} }],
      texts: [
        { type: 'text', id: 't2', x: 5, y: 6, text: 'Kept', align: 'right' },
        { type: 'text', id: 't1', x: 0, y: 0, text: 'Same name as a piece' },
        { type: 'text', id: 't3', x: 0, y: 0, text: '  ' },
        'not a caption',
      ],
    },
    CATALOG,
  );

  expect(read).toStrictEqual({
    pieces: [{ id: 't1', kind: 't', x: 1, y: 2, angle: 0, values: {} }],
    texts: [
      { type: 'text', id: 't2', x: 5, y: 6, text: 'Kept', align: 'right' },
    ],
  });
  expect(readBench({ pieces: [], texts: 'none' }, CATALOG)).toStrictEqual({
    pieces: [],
  });
});
