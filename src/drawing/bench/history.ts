/**
 * The history of the bench on screen, on the undo history of the drawing
 * editors: a change that is done is committed and can be undone; a drag shows
 * the bench as it goes and commits once, when it ends, so one drag is one step
 * back. Kept on the site's own signals, which the library takes by injection.
 */

import type {
  Cell,
  ReadonlyCell,
  SignalTools,
} from '../../state/core/cells.ts';
import type { Camera } from '../core/camera.ts';
import type { Point } from '../core/types.ts';
import { createUndoHistory } from '../core/undoHistory.ts';

import { pieceById } from './bench.ts';
import { captionById } from './captions.ts';
import { reconciledGroups } from './groups.ts';
import type { Bench } from './types.ts';

/** The caption being typed: one of the bench's, or a new one at a point. */
export type BenchTyping = { id: string } | { at: Point };

/** What the history of a bench is kept on. */
export interface BenchHistoryOptions<K extends string> {
  /** The bench on screen: the site's own signal. */
  bench: Cell<Bench<K>>;
  /**
   * A counter the history moves at every step, so `canUndo` and `canRedo`
   * follow it.
   */
  steps: Cell<number>;
  /** The items selected, by name. */
  selection: Cell<readonly string[]>;
  /** The caption being typed. */
  typing: Cell<BenchTyping | null>;
  /**
   * Where the view looks, put back to framing the sheets when a bench is
   * opened.
   * @default undefined — the camera is left alone
   */
  camera?: Cell<Camera | null>;
  /** `batch` and `computed` from the site's signals. */
  signals: Pick<SignalTools, 'batch'> & {
    computed: <T>(read: () => T) => ReadonlyCell<T>;
  };
  /**
   * What a bench is brought to before it is shown: the grid of sheets laid
   * over what is on it.
   * @default undefined — the bench as it is
   */
  settled?: (bench: Bench<K>) => Bench<K>;
  /**
   * Called when a bench is opened, before anything changes: an example's mark
   * is forgotten.
   * @default undefined — nothing is called
   */
  beforeOpen?: () => void;
  /**
   * Called when a bench is opened, in the same batch as the change: what
   * follows the bench tells an edit from a bench opened anew.
   * @default undefined — nothing is called
   */
  afterOpen?: () => void;
  /**
   * How many steps can be undone.
   * @default 200
   */
  limit?: number;
}

/** The history of the bench on screen. */
export interface BenchHistory<K extends string> {
  /** Whether there is a step to undo. */
  canUndo: ReadonlyCell<boolean>;
  /** Whether there is a step to redo. */
  canRedo: ReadonlyCell<boolean>;
  /** Show a bench while a gesture is under way, without making it a step. */
  preview: (next: Bench<K>) => void;
  /** Go back one step. */
  undo: () => void;
  /** Go forward again one step. */
  redo: () => void;
  /**
   * Commit a change.
   * @param next - The bench after it.
   * @param selected - What is selected after it: one item, several, or `null`
   * for nothing; `undefined` leaves it alone.
   * @param before - What the step goes back to, when a gesture has been
   * previewing the change.
   */
  commit: (
    next: Bench<K>,
    selected?: string | readonly string[] | null,
    before?: Bench<K>,
  ) => void;
  /**
   * Put a bench on screen in place of the one there, nothing selected.
   * @param next - The bench.
   * @param forget - Whether the history starts again, as for a file opened.
   */
  openBench: (next: Bench<K>, forget?: boolean) => void;
}

/**
 * Keep the history of the bench on screen.
 * @param options - The bench, its signals and what the site does around it.
 * @returns Its steps.
 */
export function createBenchHistory<K extends string>(
  options: BenchHistoryOptions<K>,
): BenchHistory<K> {
  const { bench, steps, selection, typing, camera, signals, limit, settled } =
    options;
  const settle = settled ?? ((value: Bench<K>) => value);
  const history = createUndoHistory<Bench<K>>({
    document: bench,
    steps,
    signals,
    limit,
    // A step shown again keeps selected only what still stands, and the
    // caption being typed only if it is still written.
    shown: (shown) => {
      const ids = selection.peek();
      const standing: string[] = [];
      for (const id of ids) {
        if (standsOn(shown, id)) standing.push(id);
      }
      if (standing.length !== ids.length) selection.value = standing;
      const writing = typing.peek();
      if (writing !== null && 'id' in writing && !standsOn(shown, writing.id)) {
        typing.value = null;
      }
    },
  });

  return {
    canUndo: signals.computed(() => history.canUndo()),
    canRedo: signals.computed(() => history.canRedo()),
    preview: history.preview,
    undo: history.undo,
    redo: history.redo,
    commit: (next, selected, before) => {
      signals.batch(() => {
        // Whatever took an item away — the eraser, Delete, a caption emptied —
        // its groups lose it too.
        history.commit(settle(reconciledGroups(next)), before);
        if (selected === undefined) return;
        selection.value = selectedAfter(selected);
      });
    },
    openBench: (next, forget = false) => {
      options.beforeOpen?.();
      const kept = settle(next);
      signals.batch(() => {
        if (forget) history.restart(kept);
        else history.commit(kept);
        selection.value = [];
        typing.value = null;
        if (camera) camera.value = null;
        options.afterOpen?.();
      });
    },
  };
}

function selectedAfter(
  selected: string | readonly string[] | null,
): readonly string[] {
  if (selected === null) return [];
  return typeof selected === 'string' ? [selected] : selected;
}

function standsOn<K extends string>(bench: Bench<K>, id: string): boolean {
  return (
    pieceById(bench, id) !== undefined || captionById(bench, id) !== undefined
  );
}
