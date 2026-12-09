import { clamp } from '../../format/core/clamp.ts';

const DEFAULT_SLICE_MS = 12;
const DEFAULT_CHUNK_SIZE = 1;

/** How {@link runInChunks} shares the thread. */
export interface RunInChunksOptions {
  /**
   * Milliseconds of work between two turns handed back to the browser. The
   * default leaves most of a 60 Hz frame for drawing and input.
   * @default 12
   */
  sliceMs?: number;
  /**
   * Items worked through between two looks at the clock. Raise it when one
   * item takes microseconds; with `sliceMs: 0` it is a fixed count of items
   * between two turns.
   * @default 1
   */
  chunkSize?: number;
  /**
   * How many items there are, for the progress of an iterable that cannot say.
   * An estimate is fine: a count past it raises it.
   * @default the length of an array, otherwise the count done so far
   */
  total?: number;
  /**
   * Called at every turn handed back, and once at the end with the exact count.
   * @default undefined
   */
  onProgress?: (done: number, total: number) => void;
  /**
   * Stops the run before the next item; the promise then rejects with the
   * signal's reason.
   * @default undefined
   */
  signal?: AbortSignal;
}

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
export async function runInChunks<TItem>(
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
    await yieldToBrowser();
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
 * @returns When the thread has had its turn.
 */
export function yieldToBrowser(): Promise<void> {
  return takeTurn(readTurnScheduling());
}

/** The two ways a thread hands itself back, as a global scope offers them. */
export interface TurnScheduling {
  /** The scope's `MessageChannel`, when it has one. */
  Channel: typeof MessageChannel | undefined;
  /** The scope's `setTimeout`, when it has one. */
  timeout: typeof setTimeout | undefined;
  /**
   * `EventTarget`'s `addEventListener`, which a channel's ports inherit: a
   * scope stripped down its prototype chain takes it from every port.
   * @default the port's own
   */
  listen?: (
    this: EventTarget,
    type: 'message',
    listener: () => void,
    options: AddEventListenerOptions,
  ) => void;
}

/**
 * The scheduling the global scope offers now. A worker that strips its scope
 * before it runs code it does not trust reads it first, while it is whole.
 * @returns The scope's channel, timeout and `addEventListener`.
 */
export function readTurnScheduling(): TurnScheduling {
  const scope = globalThis as {
    EventTarget?: typeof EventTarget;
    MessageChannel?: typeof MessageChannel;
    setTimeout?: typeof setTimeout;
  };
  const events = scope.EventTarget?.prototype;
  return {
    Channel: scope.MessageChannel,
    timeout: scope.setTimeout?.bind(globalThis),
    listen:
      events &&
      (Object.getOwnPropertyDescriptor(events, 'addEventListener')?.value as
        TurnScheduling['listen'] | undefined),
  };
}

/**
 * {@link yieldToBrowser} with the scheduling read earlier. A scope offering
 * neither a channel nor a timeout resolves at once.
 * @param scheduling - What {@link readTurnScheduling} returned.
 * @returns When the thread has had its turn.
 */
export function takeTurn(scheduling: TurnScheduling): Promise<void> {
  const { Channel, timeout, listen } = scheduling;
  return new Promise((resolve) => {
    const onScreen = typeof document !== 'undefined' && !document.hidden;
    if (Channel === undefined || (onScreen && timeout !== undefined)) {
      if (timeout === undefined) resolve();
      else timeout(resolve, 0);
      return;
    }
    const { port1, port2 } = new Channel();
    const onMessage = () => {
      port1.close();
      resolve();
    };
    if (listen === undefined) {
      port1.addEventListener('message', onMessage, { once: true });
    } else {
      listen.call(port1, 'message', onMessage, { once: true });
    }
    port1.start();
    port2.postMessage(null);
  });
}
