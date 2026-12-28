/**
 * What is selected on the bench, and what the keys and the file bar do with
 * it, as on draw: everything selected at once, an item added or taken out, a
 * group made or taken apart, the selection taken away. Every change of the
 * bench is one step of the history.
 */

import type { Cell, ReadonlyCell } from '../../state/core/cells.ts';
import {
  expandToGroups,
  outermostUnits,
  withoutGroups,
} from '../core/groups.ts';

import { groupItems, itemIds, removeItems, ungroupItems } from './groups.ts';
import type { Bench } from './types.ts';

/** What the selection of a bench is kept on. */
export interface BenchSelectionOptions<K extends string> {
  /** The bench on screen. */
  bench: ReadonlyCell<Bench<K>>;
  /** The items selected, by name. */
  selection: Cell<readonly string[]>;
  /** Commit a change of the bench as one step of its history. */
  commit: (
    next: Bench<K>,
    selected?: string | readonly string[] | null,
  ) => void;
  /** `computed` from the site's signals. */
  signals: { computed: <T>(read: () => T) => ReadonlyCell<T> };
  /**
   * The items a gesture may move, scale, turn or take away: all but those a
   * lesson keeps where they are.
   * @default undefined — every item is free
   */
  unlocked?: (ids: readonly string[]) => string[];
  /**
   * The items a gesture may take away: all but those a lesson keeps where
   * they are or as they are set.
   * @default undefined — every free item may go
   */
  removable?: (ids: readonly string[]) => string[];
}

/** What is done to the selection of a bench. */
export interface BenchSelection {
  /** Select every item of the bench a lesson lets move. */
  selectAll: () => void;
  /** Whether the selection holds two things or more that could be grouped. */
  canGroup: ReadonlyCell<boolean>;
  /** Whether the selection holds a group. */
  canUngroup: ReadonlyCell<boolean>;
  /** Group what is selected, as one step of the history. */
  groupSelected: () => void;
  /** Take apart, one level, the groups the selection holds. */
  ungroupSelected: () => void;
  /**
   * The items a press or a box picks: what it touches, grown to the whole of
   * every group it belongs to.
   * @param ids - The items touched.
   * @returns The items picked.
   */
  picked: (ids: readonly string[]) => string[];
  /**
   * Add items to the selection, or take out those already in it.
   * @param ids - The items.
   */
  toggleSelected: (ids: readonly string[]) => void;
  /**
   * Add items to the selection, keeping those already in it.
   * @param ids - The items.
   */
  addToSelection: (ids: readonly string[]) => void;
  /** Take the selected items away, but what a lesson keeps. */
  removeSelected: () => void;
  /**
   * Take items away, keeping selected what remains of the selection: the
   * eraser's stroke. It takes only what it touches, never the rest of a group.
   * @param ids - The items.
   */
  eraseItems: (ids: readonly string[]) => void;
  /**
   * The items a gesture may move, scale, turn or take away.
   * @param ids - The items.
   * @returns The items not locked.
   */
  unlocked: (ids: readonly string[]) => string[];
}

/**
 * The selection of a bench, and what is done with it.
 * @param options - The bench, its selection and its history.
 * @returns What the keys, the file bar and the pointer do with the selection.
 */
export function createBenchSelection<K extends string>(
  options: BenchSelectionOptions<K>,
): BenchSelection {
  const { bench, selection, commit, signals } = options;
  const unlocked = options.unlocked ?? ((ids: readonly string[]) => [...ids]);
  const removable =
    options.removable ?? ((ids: readonly string[]) => unlocked(ids));

  return {
    selectAll: () => {
      selection.value = unlocked(itemIds(bench.peek()));
    },
    canGroup: signals.computed(
      () => outermostUnits(bench.value.groups, selection.value).size >= 2,
    ),
    canUngroup: signals.computed(
      () => withoutGroups(bench.value.groups, selection.value) !== undefined,
    ),
    groupSelected: () => {
      const grouped = groupItems(bench.peek(), selection.peek());
      if (grouped) commit(grouped);
    },
    ungroupSelected: () => {
      const ungrouped = ungroupItems(bench.peek(), selection.peek());
      if (ungrouped) commit(ungrouped);
    },
    picked: (ids) => expandToGroups(bench.peek().groups, ids),
    toggleSelected: (ids) => {
      const current = selection.peek();
      const toggled = new Set(ids);
      const present = new Set(current);
      const next: string[] = [];
      for (const id of current) {
        if (!toggled.has(id)) next.push(id);
      }
      for (const id of ids) {
        if (!present.has(id)) next.push(id);
      }
      selection.value = next;
    },
    addToSelection: (ids) => {
      const current = selection.peek();
      const present = new Set(current);
      const next = [...current];
      for (const id of ids) {
        if (!present.has(id)) next.push(id);
      }
      selection.value = next;
    },
    removeSelected: () => {
      const ids = removable(selection.peek());
      if (ids.length === 0) return;
      commit(removeItems(bench.peek(), ids), null);
    },
    eraseItems: (ids) => {
      const erased = removable(ids);
      if (erased.length === 0) return;
      const gone = new Set(erased);
      const kept: string[] = [];
      for (const id of selection.peek()) {
        if (!gone.has(id)) kept.push(id);
      }
      commit(removeItems(bench.peek(), erased), kept);
    },
    unlocked,
  };
}
