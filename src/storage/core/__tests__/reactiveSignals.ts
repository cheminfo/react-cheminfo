import type { Cell, SignalTools } from '../../../state/core/cells.ts';

/**
 * Signals that run an effect again once a write, or the batch holding it, is
 * done, as a site's own signals do: for a test that depends on the order in
 * which the writes of a page reach an effect.
 * @returns The signal functions a site hands the library, and `signal`.
 */
export function reactiveSignals(): SignalTools & {
  signal: <T>(value: T) => Cell<T>;
} {
  const effects = new Set<() => void>();
  let depth = 0;
  let dirty = false;

  function flush(): void {
    depth++;
    try {
      while (dirty) {
        dirty = false;
        for (const effect of effects) effect();
      }
    } finally {
      depth--;
    }
  }

  function written(): void {
    dirty = true;
    if (depth === 0) flush();
  }

  return {
    batch: (callback) => {
      depth++;
      try {
        callback();
      } finally {
        depth--;
        if (depth === 0) flush();
      }
    },
    effect: (callback) => {
      effects.add(callback);
      depth++;
      try {
        callback();
      } finally {
        depth--;
        if (depth === 0) flush();
      }
      return () => {
        effects.delete(callback);
      };
    },
    untracked: (callback) => callback(),
    signal: <T>(value: T): Cell<T> => {
      let current = value;
      return {
        get value() {
          return current;
        },
        set value(next: T) {
          if (Object.is(next, current)) return;
          current = next;
          written();
        },
        peek: () => current,
      };
    },
  };
}
