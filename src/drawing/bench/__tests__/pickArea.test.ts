// @vitest-environment jsdom
import type { PointerEvent as ReactPointerEvent } from 'react';
import { expect, test } from 'vitest';

import type { ScreenMatrix } from '../../../chart/core/svgPoint.ts';
import { surface } from '../../../hooks/ui/__tests__/captureSurface.ts';
import type { Box } from '../../core/types.ts';
import { EMPTY_BENCH, addPiece } from '../bench.ts';
import { itemIds } from '../groups.ts';
import type { BenchMarquee } from '../pickArea.ts';
import { createPickArea } from '../pickArea.ts';
import { createBenchSelection } from '../selection.ts';
import type { BenchGeometry } from '../selectionArea.ts';
import type { PickTool } from '../tools.ts';
import type { Bench } from '../types.ts';

import { BLOCK, SIGNALS, cell } from './benchCells.ts';

type Kind = 'block';

const HALF = 10;

const GEOMETRY: BenchGeometry<Kind> = {
  pieceBox: (piece) => ({
    x: piece.x - HALF,
    y: piece.y - HALF,
    width: 2 * HALF,
    height: 2 * HALF,
  }),
  pieceOutline: (piece) => [
    { x: piece.x - HALF, y: piece.y - HALF },
    { x: piece.x + HALF, y: piece.y - HALF },
    { x: piece.x + HALF, y: piece.y + HALF },
    { x: piece.x - HALF, y: piece.y + HALF },
  ],
  captionBox: () => ({ x: 0, y: 0, width: 0, height: 0 }),
  captionOutline: () => [],
};

// Three blocks: block1 and block2 side by side, block3 below block1.
function threeBlocks(): Bench<Kind> {
  let bench: Bench<Kind> = EMPTY_BENCH;
  for (const at of [
    { x: 100, y: 100 },
    { x: 300, y: 100 },
    { x: 100, y: 300 },
  ]) {
    bench = addPiece(bench, 'block', BLOCK, at).bench;
  }
  return bench;
}

// A canvas drawn at one pixel per point, pressed by pointer 1.
function start(
  options: {
    bench?: Bench<Kind>;
    unlocked?: (ids: readonly string[]) => string[];
    seen?: boolean;
  } = {},
) {
  const { element } = surface([1]);
  const matrix: ScreenMatrix = {
    a: 1,
    b: 0,
    c: 0,
    d: 1,
    e: 0,
    f: 0,
    inverse: () => matrix,
  };
  Object.assign(element, {
    getScreenCTM: () => (options.seen === false ? null : matrix),
  });
  const bench = cell<Bench<Kind>>(options.bench ?? threeBlocks());
  const selection = cell<readonly string[]>([]);
  const marquee = cell<BenchMarquee | null>(null);
  const marquees: Array<BenchMarquee | null> = [];
  const actions = createBenchSelection<Kind>({
    bench,
    selection,
    commit: (next, selected) => {
      bench.value = next;
      if (selected === undefined) return;
      if (selected === null) {
        selection.value = [];
      } else {
        selection.value = typeof selected === 'string' ? [selected] : selected;
      }
    },
    signals: SIGNALS,
    unlocked: options.unlocked,
  });
  const pickArea = createPickArea<Kind>({
    bench,
    geometry: GEOMETRY,
    selection,
    marquee: {
      get value() {
        return marquee.value;
      },
      set value(next: BenchMarquee | null) {
        marquee.value = next;
        marquees.push(next);
      },
      peek: marquee.peek,
    },
    picked: actions.picked,
    addToSelection: actions.addToSelection,
    eraseItems: actions.eraseItems,
    unlocked: options.unlocked,
  });
  const press = (tool: PickTool, x: number, y: number, shiftKey = false) => {
    pickArea(
      {
        clientX: x,
        clientY: y,
        shiftKey,
        pointerId: 1,
        currentTarget: element,
      } as unknown as ReactPointerEvent<SVGElement>,
      tool,
    );
  };
  const send = (type: 'pointermove' | 'pointerup', x: number, y: number) => {
    element.dispatchEvent(
      Object.assign(new Event(type), { pointerId: 1, clientX: x, clientY: y }),
    );
  };
  return { bench, selection, marquee, marquees, press, send };
}

test('a box dragged across empty space selects what it wholly encloses, and is drawn as it goes', () => {
  const { selection, marquee, marquees, press, send } = start();
  selection.value = ['block3'];

  press('select', 50, 50);

  expect(selection.value).toStrictEqual([]);

  send('pointermove', 52, 52);

  expect(marquee.value).toBeNull();

  send('pointermove', 150, 150);

  expect(marquee.value).toStrictEqual({
    box: { x: 50, y: 50, width: 100, height: 100 } satisfies Box,
  });

  send('pointerup', 150, 150);

  expect(marquees.at(-1)).toBeNull();
  expect(selection.value).toStrictEqual(['block1']);
});

test('a press that goes nowhere only lets go of the selection', () => {
  const { selection, marquees, press, send } = start();
  selection.value = ['block1'];

  press('lasso', 200, 200);
  send('pointerup', 200, 200);

  expect(selection.value).toStrictEqual([]);
  expect(marquees).toStrictEqual([null]);
});

test('Shift adds what the box encloses to the selection, and keeps what was selected', () => {
  const { selection, press, send } = start();
  selection.value = ['block3'];

  press('select', 50, 50, true);

  expect(selection.value).toStrictEqual(['block3']);

  send('pointermove', 350, 150);
  send('pointerup', 350, 150);

  expect(selection.value).toStrictEqual(['block3', 'block1', 'block2']);
});

test('a loop drawn with the lasso selects what it wholly encloses', () => {
  const { selection, marquee, press, send } = start();

  press('lasso', 60, 260);
  send('pointermove', 140, 260);
  send('pointermove', 141, 261);
  send('pointermove', 140, 340);

  expect(marquee.value).toStrictEqual({
    loop: [
      { x: 60, y: 260 },
      { x: 140, y: 260 },
      { x: 140, y: 340 },
    ],
  });

  send('pointermove', 60, 340);
  send('pointerup', 60, 340);

  expect(selection.value).toStrictEqual(['block3']);
});

test('the eraser takes away what its box encloses, and lets go of nothing', () => {
  const { bench, selection, press, send } = start();
  selection.value = ['block2'];

  press('erase', 50, 50);

  expect(selection.value).toStrictEqual(['block2']);

  send('pointermove', 150, 150);
  send('pointerup', 150, 150);

  expect(itemIds(bench.value)).toStrictEqual(['block2', 'block3']);
  expect(selection.value).toStrictEqual(['block2']);
});

test('a box takes the whole of a group it touches, and never what a lesson locks', () => {
  const grouped: Bench<Kind> = {
    ...threeBlocks(),
    groups: [{ id: 'group1', members: ['block1', 'block2'] }],
  };
  const free = start({ bench: grouped });
  free.press('select', 50, 50);
  free.send('pointermove', 150, 150);
  free.send('pointerup', 150, 150);

  expect(free.selection.value).toStrictEqual(['block1', 'block2']);

  const locked = start({
    bench: grouped,
    unlocked: (ids) => ids.filter((id) => id !== 'block2'),
  });
  locked.press('select', 50, 50);
  locked.send('pointermove', 150, 150);
  locked.send('pointerup', 150, 150);

  expect(locked.selection.value).toStrictEqual(['block1']);
});

test('a press on a canvas that is not on screen does nothing', () => {
  const { selection, marquees, press } = start({ seen: false });
  selection.value = ['block1'];

  press('select', 50, 50);

  expect(selection.value).toStrictEqual(['block1']);
  expect(marquees).toStrictEqual([]);
});
