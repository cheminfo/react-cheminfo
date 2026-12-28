import type { Cell, ReadonlyCell } from '../../../state/core/cells.ts';
import { EMPTY_BENCH, addPiece } from '../bench.ts';
import type { Bench, PieceSpec } from '../types.ts';

/**
 * A signal as a test keeps one: a value, and the way to read it quietly.
 * @param initial - Its first value.
 * @returns The cell.
 */
export function cell<T>(initial: T): Cell<T> {
  let current = initial;
  return {
    get value() {
      return current;
    },
    set value(next: T) {
      current = next;
    },
    peek: () => current,
  };
}

/** The `batch` and `computed` of a site's signals, with nothing cached. */
export const SIGNALS = {
  batch: (callback: () => void) => {
    callback();
  },
  computed: <T>(read: () => T): ReadonlyCell<T> => ({
    get value() {
      return read();
    },
    peek: read,
  }),
};

/** A kind that takes no setting. */
export const BLOCK: PieceSpec = {
  name: 'block',
  hint: 'A block.',
  parameters: [],
};

/**
 * A bench holding blocks.
 * @param count - How many.
 * @returns The bench, its blocks named `block1`, `block2`…, a point apart.
 */
export function benchOfBlocks(count: number): Bench<'block'> {
  let bench: Bench<'block'> = EMPTY_BENCH;
  for (let index = 0; index < count; index++) {
    bench = addPiece(bench, 'block', BLOCK, { x: index * 100, y: 0 }).bench;
  }
  return bench;
}
