import { expect, test } from 'vitest';

import { addCaption } from '../captions.ts';
import { itemIds } from '../groups.ts';
import type { BenchSelectionOptions } from '../selection.ts';
import { createBenchSelection } from '../selection.ts';
import type { Bench } from '../types.ts';

import { SIGNALS, benchOfBlocks, cell } from './benchCells.ts';

type Kind = 'block';

// Three blocks and a caption.
function written(): Bench<Kind> {
  return addCaption(benchOfBlocks(3), { x: 0, y: 40 }, 'Focus').bench;
}

function start(options: Partial<BenchSelectionOptions<Kind>> = {}) {
  const bench = cell<Bench<Kind>>(written());
  const selection = cell<readonly string[]>([]);
  const commits: Array<{
    bench: Bench<Kind>;
    selected: string | readonly string[] | null | undefined;
  }> = [];
  const actions = createBenchSelection<Kind>({
    bench,
    selection,
    commit: (next, selected) => {
      commits.push({ bench: next, selected });
      bench.value = next;
      if (selected === null) {
        selection.value = [];
      } else if (selected !== undefined) {
        selection.value = typeof selected === 'string' ? [selected] : selected;
      }
    },
    signals: SIGNALS,
    ...options,
  });
  return { bench, selection, commits, actions };
}

test('everything is selected at once, the captions after the pieces', () => {
  const { selection, actions } = start();

  actions.selectAll();

  expect(selection.value).toStrictEqual(['block1', 'block2', 'block3', 't1']);
});

test('a lesson keeps what it locks out of the selection, and out of what is taken away', () => {
  const locked = new Set(['block2']);
  const free = (ids: readonly string[]) => ids.filter((id) => !locked.has(id));
  const { bench, selection, commits, actions } = start({ unlocked: free });

  actions.selectAll();

  expect(selection.value).toStrictEqual(['block1', 'block3', 't1']);
  expect(actions.unlocked(['block1', 'block2'])).toStrictEqual(['block1']);

  selection.value = ['block1', 'block2', 'block3', 't1'];
  actions.removeSelected();

  expect(commits).toHaveLength(1);
  expect(itemIds(bench.value)).toStrictEqual(['block2']);
  expect(bench.value.texts).toBeUndefined();
});

test('a lesson may keep a piece from being taken away while letting it move', () => {
  const { bench, selection, commits, actions } = start({
    removable: (ids) => ids.filter((id) => id !== 'block3'),
  });
  selection.value = ['block3'];

  actions.removeSelected();
  actions.eraseItems(['block3']);

  expect(commits).toHaveLength(0);
  expect(bench.value.pieces).toHaveLength(3);

  selection.value = ['block1', 'block3'];
  actions.removeSelected();

  expect(itemIds(bench.value)).toStrictEqual(['block2', 'block3', 't1']);
});

test('an item is added to the selection, or taken out of it, in the order it comes', () => {
  const { selection, actions } = start();
  selection.value = ['block1', 'block2'];

  actions.addToSelection(['block2', 'block3']);

  expect(selection.value).toStrictEqual(['block1', 'block2', 'block3']);

  actions.toggleSelected(['block1', 't1']);

  expect(selection.value).toStrictEqual(['block2', 'block3', 't1']);
});

test('nothing selected takes nothing away, and what is removed is no longer selected', () => {
  const { selection, commits, actions } = start();

  actions.removeSelected();

  expect(commits).toHaveLength(0);

  selection.value = ['block1'];
  actions.removeSelected();

  expect(commits).toHaveLength(1);
  expect(commits[0]?.selected).toBeNull();
  expect(selection.value).toStrictEqual([]);
});

test('the eraser takes what it touches and keeps selected what remains of the selection', () => {
  const { bench, selection, commits, actions } = start();
  selection.value = ['block1', 'block2'];

  actions.eraseItems([]);

  expect(commits).toHaveLength(0);

  actions.eraseItems(['block1', 't1']);

  expect(commits[0]?.selected).toStrictEqual(['block2']);
  expect(itemIds(bench.value)).toStrictEqual(['block2', 'block3']);
  expect(bench.value.texts).toBeUndefined();
});

test('two things can be grouped, a group can be taken apart, and a press picks the whole group', () => {
  const { bench, selection, commits, actions } = start();

  expect(actions.canGroup.value).toBe(false);
  expect(actions.canUngroup.value).toBe(false);

  actions.groupSelected();
  actions.ungroupSelected();

  expect(commits).toHaveLength(0);

  selection.value = ['block1', 'block2'];

  expect(actions.canGroup.value).toBe(true);
  expect(actions.canUngroup.value).toBe(false);

  actions.groupSelected();

  expect(bench.value.groups).toStrictEqual([
    { id: 'group1', members: ['block1', 'block2'] },
  ]);
  expect(actions.picked(['block2'])).toStrictEqual(['block1', 'block2']);
  expect(actions.picked(['block3'])).toStrictEqual(['block3']);

  selection.value = ['block1'];

  expect(actions.canGroup.value).toBe(false);
  expect(actions.canUngroup.value).toBe(true);

  actions.ungroupSelected();

  expect(bench.value.groups).toBeUndefined();
  expect(commits).toHaveLength(2);
});
