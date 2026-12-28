import { expect, test } from 'vitest';

import type { Camera } from '../../core/camera.ts';
import { EMPTY_BENCH } from '../bench.ts';
import { addCaption } from '../captions.ts';
import type { BenchTyping } from '../history.ts';
import { createBenchHistory } from '../history.ts';
import type { Bench } from '../types.ts';

import { SIGNALS, benchOfBlocks, cell } from './benchCells.ts';

type Kind = 'block';

const CAMERA: Camera = { x: 1, y: 2, zoom: 3 };

function open(options: { settled?: (bench: Bench<Kind>) => Bench<Kind> } = {}) {
  const bench = cell<Bench<Kind>>(EMPTY_BENCH);
  const steps = cell(0);
  const selection = cell<readonly string[]>([]);
  const typing = cell<BenchTyping | null>(null);
  const camera = cell<Camera | null>(CAMERA);
  const calls: string[] = [];
  const history = createBenchHistory<Kind>({
    bench,
    steps,
    selection,
    typing,
    camera,
    signals: SIGNALS,
    beforeOpen: () => calls.push('before'),
    afterOpen: () => calls.push(`after:${bench.peek().pieces.length}`),
    ...options,
  });
  return { bench, steps, selection, typing, camera, calls, history };
}

test('a change is a step: it can be undone and done again, and selects what the step names', () => {
  const { bench, selection, history } = open();
  const two = benchOfBlocks(2);

  expect([history.canUndo.value, history.canRedo.value]).toStrictEqual([
    false,
    false,
  ]);

  history.commit(two, ['block1', 'block2']);

  expect(bench.value).toBe(two);
  expect(selection.value).toStrictEqual(['block1', 'block2']);
  expect([history.canUndo.value, history.canRedo.value]).toStrictEqual([
    true,
    false,
  ]);

  history.undo();

  expect(bench.value).toBe(EMPTY_BENCH);
  expect(selection.value).toStrictEqual([]);
  expect([history.canUndo.value, history.canRedo.value]).toStrictEqual([
    false,
    true,
  ]);

  history.redo();

  expect(bench.value).toBe(two);
});

test('what a step selects is one item, several, nothing, or what was selected', () => {
  const { selection, history } = open();
  const three = benchOfBlocks(3);

  history.commit(three, 'block2');

  expect(selection.value).toStrictEqual(['block2']);

  history.commit(benchOfBlocks(2), ['block1', 'block2']);

  expect(selection.value).toStrictEqual(['block1', 'block2']);

  history.commit(three);

  expect(selection.value).toStrictEqual(['block1', 'block2']);

  history.commit(benchOfBlocks(1), null);

  expect(selection.value).toStrictEqual([]);
});

test('a step shown again keeps selected only what still stands, and the caption typed only while it is written', () => {
  const { selection, typing, history } = open();
  const written = addCaption(benchOfBlocks(1), { x: 0, y: 0 }, 'Focus');
  history.commit(benchOfBlocks(1), 'block1');
  history.commit(written.bench, ['block1', written.id as string]);
  typing.value = { id: written.id as string };

  history.undo();

  expect(selection.value).toStrictEqual(['block1']);
  expect(typing.value).toBeNull();

  history.redo();
  typing.value = { at: { x: 5, y: 5 } };
  history.undo();

  expect(typing.value).toStrictEqual({ at: { x: 5, y: 5 } });
});

test('a drag previews the bench, and one commit against where it started is one step', () => {
  const { bench, steps, history } = open();
  const start = benchOfBlocks(1);
  history.commit(start);
  const stepsBefore = steps.value;

  history.preview(benchOfBlocks(2));
  history.preview(benchOfBlocks(3));

  expect(bench.value.pieces).toHaveLength(3);
  expect(steps.value).toBe(stepsBefore);

  history.commit(benchOfBlocks(3), undefined, start);
  history.undo();

  expect(bench.value).toBe(start);
});

test('the groups of what is committed lose the items taken away', () => {
  const { bench, history } = open();
  const grouped: Bench<Kind> = {
    ...benchOfBlocks(2),
    groups: [{ id: 'group1', members: ['block1', 'block2', 'block9'] }],
  };

  history.commit(grouped);

  expect(bench.value.groups).toStrictEqual([
    { id: 'group1', members: ['block1', 'block2'] },
  ]);

  history.commit({ ...grouped, pieces: grouped.pieces.slice(0, 1) });

  expect(bench.value.groups).toBeUndefined();
});

test('a bench is settled before it is committed or opened', () => {
  const { bench, history } = open({
    settled: (value) => ({ ...value, settings: { sheets: 2 } }),
  });

  history.commit(benchOfBlocks(1));

  expect(bench.value.settings).toStrictEqual({ sheets: 2 });

  history.openBench(benchOfBlocks(2));

  expect(bench.value.settings).toStrictEqual({ sheets: 2 });
});

test('a bench opened is selected nowhere, framed anew, and calls the site before and after', () => {
  const { bench, selection, typing, camera, calls, history } = open();
  history.commit(benchOfBlocks(1), 'block1');
  typing.value = { at: { x: 1, y: 1 } };

  history.openBench(benchOfBlocks(2));

  expect(bench.value.pieces).toHaveLength(2);
  expect(selection.value).toStrictEqual([]);
  expect(typing.value).toBeNull();
  expect(camera.value).toBeNull();
  expect(calls).toStrictEqual(['before', 'after:2']);
  expect(history.canUndo.value).toBe(true);
});

test('a bench opened as a file forgets the steps before it', () => {
  const { camera, history } = open();
  history.commit(benchOfBlocks(1));
  camera.value = CAMERA;

  history.openBench(benchOfBlocks(2), true);

  expect([history.canUndo.value, history.canRedo.value]).toStrictEqual([
    false,
    false,
  ]);
  expect(camera.value).toBeNull();
});

test('the steps kept are as many as the limit says, and a bench with no camera opens without one', () => {
  const bench = cell<Bench<Kind>>(EMPTY_BENCH);
  const history = createBenchHistory<Kind>({
    bench,
    steps: cell(0),
    selection: cell<readonly string[]>([]),
    typing: cell<BenchTyping | null>(null),
    signals: SIGNALS,
    limit: 1,
  });

  history.openBench(benchOfBlocks(1));
  history.commit(benchOfBlocks(2));
  history.commit(benchOfBlocks(3));
  history.undo();
  history.undo();

  expect(bench.value.pieces).toHaveLength(2);
});
