// runInChunks and yieldToBrowser handing the thread back with a message on a
// channel of its own wherever no page is on screen, as
// src/worker/core/chunks.ts writes them: its types stripped
// (node:module stripTypeScriptTypes) and written into the doc comments, clamp
// (src/format/core/clamp.ts) copied in so the file also runs in a browser's
// worker, the functions renamed.

const DEFAULT_SLICE_MS = 12;
const DEFAULT_CHUNK_SIZE = 1;

/**
 * Work through a long list on this thread without freezing the page: the work
 * runs in slices, and the browser gets a turn — to paint the progress, to
 * handle a click on Cancel — between two of them.
 *
 * Meant for items that each cost real work: a molecule parsed, a row enriched,
 * a record converted. Numeric inner loops belong in a plain `for` loop.
 * @param {object} items - The items, an array or any iterable, including an async one such as a streamed file.
 * @param {(item: unknown, index: number) => unknown} work - Called with each item and its index; may return a promise, which is awaited.
 * @param {object} [options] - sliceMs, chunkSize, total, onProgress and signal, as RunInChunksOptions of src/worker/core/chunks.ts describes them.
 * @returns {Promise<number>} How many items were worked through.
 */
export async function runInChunksChannel(items, work, options = {}) {
  const {
    sliceMs = DEFAULT_SLICE_MS,
    chunkSize = DEFAULT_CHUNK_SIZE,
    total,
    onProgress,
    signal,
  } = options;
  const slice = clamp(sliceMs, 0, Number.MAX_SAFE_INTEGER, DEFAULT_SLICE_MS);
  const every = Math.trunc(
    clamp(chunkSize, 1, Number.MAX_SAFE_INTEGER, DEFAULT_CHUNK_SIZE),
  );
  const known = total ?? (Array.isArray(items) ? items.length : 0);

  signal?.throwIfAborted();
  let done = 0;
  let sliceStart = performance.now();

  function isDue() {
    return done % every === 0 && performance.now() - sliceStart >= slice;
  }

  async function settle(result) {
    if (result instanceof Promise) await result;
    signal?.throwIfAborted();
    if (!isDue()) return;
    onProgress?.(done, Math.max(known, done));
    await yieldToBrowserChannel();
    signal?.throwIfAborted();
    sliceStart = performance.now();
  }

  if (Symbol.iterator in items) {
    // A plain loop, so a synchronous item costs no promise of its own.
    for (const item of items) {
      const result = work(item, done);
      done += 1;
      if (result instanceof Promise || isDue()) {
        // eslint-disable-next-line no-await-in-loop -- items run in order, and the thread is handed back between slices
        await settle(result);
      } else {
        signal?.throwIfAborted();
      }
    }
  } else {
    for await (const item of items) {
      const result = work(item, done);
      done += 1;
      await settle(result);
    }
  }

  onProgress?.(done, done);
  return done;
}

/**
 * Give the thread a turn in the middle of long work: a page paints and reads
 * the click that cancels the work, a worker reads the message that does.
 *
 * A task rather than a resolved promise, because a page paints and a worker
 * reads its messages between tasks, never between microtasks; and
 * `setTimeout` rather than `requestAnimationFrame`, which a background tab
 * stops calling and a worker or a test does not have.
 *
 * Only a page on screen takes `setTimeout`. Everywhere else — a background
 * tab, a worker, a test, a server — the turn is a message on a channel of its
 * own: a background tab holds `setTimeout` to one call a second, a worker
 * waits at least 4 ms for a timeout set from inside a timeout five deep, and
 * Node at least 1 ms for any, so work handing back every 12 ms would spend up
 * to a quarter of its time waiting. The channel is new at each turn and closed
 * once it has served: a message the thread already holds, on any port, is read
 * first, and nothing is left holding a server's process open.
 * @returns {Promise<void>} When the thread has had its turn.
 */
export function yieldToBrowserChannel() {
  return new Promise((resolve) => {
    if (typeof document !== 'undefined' && !document.hidden) {
      setTimeout(resolve, 0);
      return;
    }
    const { port1, port2 } = new MessageChannel();
    port1.addEventListener(
      'message',
      () => {
        port1.close();
        resolve();
      },
      { once: true },
    );
    port1.start();
    port2.postMessage(null);
  });
}

/**
 * A number held inside a range.
 *
 * A value that is not a finite number — `NaN` from a failed parse, an infinity
 * from a division by zero, a stray value from a link — is not a position
 * between the bounds, so it lands on the fallback rather than on whichever
 * bound the comparison happens to pick.
 * @param {number} value - The number to hold.
 * @param {number} min - The smallest value allowed.
 * @param {number} max - The largest value allowed.
 * @param {number} [fallback] - What a value that is not finite becomes. Defaults to `min`.
 * @returns {number} The value, raised to `min` or lowered to `max` when it runs past them.
 */
function clamp(value, min, max, fallback = min) {
  if (!Number.isFinite(value)) return fallback;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}
