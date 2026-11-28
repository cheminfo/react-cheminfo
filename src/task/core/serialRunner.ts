/**
 * Running asynchronous work one piece at a time: each task starts once every
 * task handed in before it has settled. For work that changes one thing
 * across an `await` — a canvas whose scene is rebuilt, a decoder that reads
 * on from where it stopped — where two tasks interleaved would each act on
 * what the other left half done.
 */

/** Runs what it is given after everything handed to it before. */
export interface SerialRunner {
  /**
   * Queue `task`, and resolve to what it returns.
   * @param task - The work to run once the queue reaches it.
   * @returns What `task` resolved to; its rejection reaches this caller alone.
   */
  run: <Result>(task: () => Promise<Result>) => Promise<Result>;
}

/**
 * A queue of one.
 * @returns The runner. A task that throws is reported to whoever queued it and
 * never stalls the tasks behind it.
 */
export function createSerialRunner(): SerialRunner {
  let tail: Promise<unknown> = Promise.resolve();
  return {
    run: <Result>(task: () => Promise<Result>): Promise<Result> => {
      const result = tail.then(task);
      // The next task waits for this one to settle, whatever its outcome:
      // a failure is `result`'s, handed to this task's caller.
      tail = result.catch(() => undefined);
      return result;
    },
  };
}
