// @vitest-environment jsdom
import type { PointerEvent as ReactPointerEvent } from 'react';
import { expect, test } from 'vitest';

import type { ScreenMatrix } from '../../../chart/core/svgPoint.ts';
import { surface } from '../../../hooks/ui/__tests__/captureSurface.ts';
import { movePiece, pieceById } from '../bench.ts';
import { createBenchPress } from '../benchPress.ts';
import { addCaption, captionById } from '../captions.ts';
import { itemIds } from '../groups.ts';
import type { BenchTyping } from '../history.ts';
import { createBenchHistory } from '../history.ts';
import { createBenchSelection } from '../selection.ts';
import { moveItems } from '../transform.ts';
import type { Bench } from '../types.ts';

import { SIGNALS, benchOfBlocks, cell } from './benchCells.ts';

type Kind = 'block';

// Three blocks a hundred points apart on a row from the origin, and a caption
// below them.
function written(): Bench<Kind> {
  return addCaption(benchOfBlocks(3), { x: 100, y: 200 }, 'Focus').bench;
}

function start(
  options: {
    tool?: string;
    isLocked?: (id: string) => boolean;
    unlocked?: (ids: readonly string[]) => string[];
    bench?: Bench<Kind>;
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
  Object.assign(element, { getScreenCTM: () => matrix });
  const bench = cell<Bench<Kind>>(options.bench ?? written());
  const tool = cell(options.tool ?? 'select');
  const typing = cell<BenchTyping | null>(null);
  const selection = cell<readonly string[]>([]);
  const started: BenchTyping[] = [];
  const calls: string[] = [];
  const history = createBenchHistory<Kind>({
    bench,
    steps: cell(0),
    selection,
    typing,
    signals: SIGNALS,
  });
  const actions = createBenchSelection<Kind>({
    bench,
    selection,
    commit: history.commit,
    signals: SIGNALS,
    unlocked: options.unlocked,
  });
  const press = createBenchPress<Kind>({
    bench,
    tool,
    typing,
    selection,
    actions,
    history,
    startTyping: (next) => started.push(next),
    moveSelection: moveItems,
    placePiece: movePiece,
    isLocked: options.isLocked,
    holdView: () => calls.push('hold'),
  });
  const down = (
    id: string,
    x: number,
    y: number,
    init: { button?: number; shiftKey?: boolean; seen?: boolean } = {},
  ) => {
    const event = {
      button: init.button ?? 0,
      shiftKey: init.shiftKey ?? false,
      clientX: x,
      clientY: y,
      pointerId: 1,
      currentTarget: element,
      stopPropagation: () => calls.push('stop'),
      preventDefault: () => calls.push('prevent'),
    } as unknown as ReactPointerEvent<SVGElement>;
    press(
      event,
      id,
      init.seen === false ? null : (element as unknown as SVGSVGElement),
    );
  };
  const send = (type: 'pointermove' | 'pointerup', x: number, y: number) => {
    element.dispatchEvent(
      Object.assign(new Event(type), { pointerId: 1, clientX: x, clientY: y }),
    );
  };
  return {
    bench,
    tool,
    typing,
    selection,
    started,
    calls,
    history,
    down,
    send,
  };
}

test('a piece pressed and dragged follows the pointer, and is one step once let go', () => {
  const { bench, selection, history, calls, down, send } = start();

  down('block1', 0, 0);

  expect(selection.value).toStrictEqual(['block1']);
  expect(calls).toStrictEqual(['stop', 'prevent', 'hold']);

  send('pointermove', 30, 20);

  expect(pieceById(bench.value, 'block1')).toMatchObject({ x: 30, y: 20 });
  expect(history.canUndo.value).toBe(false);

  send('pointermove', 50, 30);
  send('pointerup', 50, 30);

  expect(pieceById(bench.value, 'block1')).toMatchObject({ x: 50, y: 30 });
  expect(history.canUndo.value).toBe(true);

  history.undo();

  expect(pieceById(bench.value, 'block1')).toMatchObject({ x: 0, y: 0 });
});

test('a piece keeps the distance from where it was grabbed to its centre', () => {
  const { bench, down, send } = start();

  down('block2', 110, 5);
  send('pointermove', 210, 105);
  send('pointerup', 210, 105);

  expect(pieceById(bench.value, 'block2')).toMatchObject({ x: 200, y: 100 });
});

test('a click that trembles moves nothing and is no step', () => {
  const { bench, history, down, send } = start();
  const before = bench.value;

  down('block1', 0, 0);
  send('pointermove', 1, 1);
  send('pointerup', 1, 1);

  expect(bench.value).toBe(before);
  expect(history.canUndo.value).toBe(false);
});

test('a selection of several moves as one, and a click inside it narrows it to the item', () => {
  const { bench, selection, down, send } = start();
  selection.value = ['block1', 'block2'];

  down('block1', 0, 0);
  send('pointermove', 20, 10);
  send('pointerup', 20, 10);

  expect(pieceById(bench.value, 'block1')).toMatchObject({ x: 20, y: 10 });
  expect(pieceById(bench.value, 'block2')).toMatchObject({ x: 120, y: 10 });
  expect(pieceById(bench.value, 'block3')).toMatchObject({ x: 200, y: 0 });
  expect(selection.value).toStrictEqual(['block1', 'block2']);

  down('block2', 120, 10);
  send('pointerup', 120, 10);

  expect(selection.value).toStrictEqual(['block2']);
});

test('Shift and a press add the item to the selection or take it out, and drag nothing', () => {
  const { selection, calls, down } = start();
  selection.value = ['block1'];

  down('block2', 100, 0, { shiftKey: true });

  expect(selection.value).toStrictEqual(['block1', 'block2']);

  down('block1', 0, 0, { shiftKey: true });

  expect(selection.value).toStrictEqual(['block2']);
  expect(calls).toStrictEqual(['stop', 'prevent', 'stop', 'prevent']);
});

test('the eraser takes the item away, and the text tool leaves a piece to the tool', () => {
  const erasing = start({ tool: 'erase' });

  erasing.down('block1', 0, 0);

  expect(itemIds(erasing.bench.value)).toStrictEqual([
    'block2',
    'block3',
    't1',
  ]);
  expect(erasing.calls).toStrictEqual(['stop', 'prevent']);

  const writing = start({ tool: 'text' });
  writing.down('block1', 0, 0);

  expect(writing.calls).toStrictEqual([]);
  expect(writing.started).toStrictEqual([]);

  writing.down('t1', 100, 200);

  expect(writing.started).toStrictEqual([{ id: 't1' }]);
  expect(writing.calls).toStrictEqual(['stop', 'prevent']);
});

test('a caption is dragged where it is let go, and opened by a click on it once selected', () => {
  const { bench, selection, started, down, send } = start();

  down('t1', 100, 200);
  send('pointerup', 100, 200);

  expect(started).toStrictEqual([]);
  expect(selection.value).toStrictEqual(['t1']);

  down('t1', 100, 200);
  send('pointerup', 100, 200);

  expect(started).toStrictEqual([{ id: 't1' }]);

  down('t1', 100, 200);
  send('pointermove', 140, 230);
  send('pointerup', 140, 230);

  expect(captionById(bench.value, 't1')).toMatchObject({ x: 140, y: 230 });
  expect(started).toHaveLength(1);
});

test('a lesson keeps a piece where it is: pressed, it is selected alone and stays, and a drag leaves it out', () => {
  const locked = new Set(['block2']);
  const { bench, selection, calls, down, send } = start({
    isLocked: (id) => locked.has(id),
    unlocked: (ids) => ids.filter((id) => !locked.has(id)),
  });

  down('block2', 100, 0);
  send('pointermove', 150, 50);
  send('pointerup', 150, 50);

  expect(selection.value).toStrictEqual(['block2']);
  expect(pieceById(bench.value, 'block2')).toMatchObject({ x: 100, y: 0 });
  expect(calls).toStrictEqual(['stop', 'prevent']);

  selection.value = ['block1', 'block2'];
  down('block1', 0, 0);
  send('pointermove', 10, 10);
  send('pointerup', 10, 10);

  expect(selection.value).toStrictEqual(['block1']);
  expect(pieceById(bench.value, 'block1')).toMatchObject({ x: 10, y: 10 });
});

test('a press that is not the main button, a press while typing, or one off the canvas does nothing', () => {
  const { typing, selection, calls, down } = start();

  down('block1', 0, 0, { button: 2 });
  down('block1', 0, 0, { seen: false });
  typing.value = { at: { x: 0, y: 0 } };
  down('block1', 0, 0);

  expect(selection.value).toStrictEqual([]);
  expect(calls).toStrictEqual(['stop']);
});
