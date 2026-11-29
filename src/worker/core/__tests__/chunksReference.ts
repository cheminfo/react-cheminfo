// runInChunks and yieldToBrowser of react-cheminfo 0.152.1
// (src/worker/core/chunks.ts at that release), the reference of the
// differential tests: the same code, renamed, its import pointed from
// __tests__. Without a page that is shown it hands the thread back with a
// timeout.
import { clamp } from '../../../format/core/clamp.ts';
import type { RunInChunksOptions } from '../chunks.ts';

const DEFAULT_SLICE_MS = 12;
const DEFAULT_CHUNK_SIZE = 1;

/**
 * Work through a long list on this thread without freezing the page: the work
 * runs in slices, and the browser gets a turn — to paint the progress, to
 * handle a click on Cancel — between two of them.
 *
 * Meant for items that each cost real work: a molecule parsed, a row enriched,
 * a record converted. Numeric inner loops belong in a plain `for` loop.
 * @param items - The items, an array or any iterable, including an async one such as a streamed file.
 * @param work - Called with each item and its index; may return a promise, which is awaited.
 * @param options - See {@link RunInChunksOptions}.
 * @returns How many items were worked through.
 */
export async function runInChunksReference<TItem>(
  items: Iterable<TItem> | AsyncIterable<TItem>,
  work: (item: TItem, index: number) => unknown,
  options: RunInChunksOptions = {},
): Promise<number> {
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

  function isDue(): boolean {
    return done % every === 0 && performance.now() - sliceStart >= slice;
  }

  async function settle(result: unknown): Promise<void> {
    if (result instanceof Promise) await result;
    signal?.throwIfAborted();
    if (!isDue()) return;
    onProgress?.(done, Math.max(known, done));
    await yieldToBrowserReference();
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
 * Give the browser a turn in the middle of long work: it can paint, and read
 * the click or the message that cancels the work.
 *
 * A macrotask rather than a resolved promise, because the browser paints and a
 * worker reads its messages between tasks, never between microtasks; and
 * `setTimeout` rather than `requestAnimationFrame`, which a background tab
 * stops calling and a worker or a test does not have.
 *
 * A hidden page takes a message instead: a background tab holds `setTimeout` to
 * one call a second, so work that yields after every molecule would all but
 * stop the moment somebody changed tabs.
 * @returns When the browser has had its turn.
 */
export function yieldToBrowserReference(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || !document.hidden) {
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
