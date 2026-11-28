/**
 * Work asked for by slot, the latest ask winning: a slot — a pane's picture,
 * a table, a count over every frame, a link being read — runs one task at a
 * time, under the key of what it asks. Asking the same key again changes
 * nothing; asking another aborts the run on its way and starts the next, at
 * once or once it has stayed asked for a while — or, for an ask that moves
 * along what plays (`keepRunning`), lets the run on its way finish, its
 * answer told, and starts once it has. Anything else of a run a newer one
 * replaced — its answer, its failure, its progress — is never told, so no
 * caller keeps a ticket of its own. What is answered is the caller's to keep:
 * the slot only remembers the key it asked last.
 */

import type {
  LatestRunContext,
  LatestRunOptions,
  LatestRuns,
} from './types.ts';

/** One run of a slot. */
interface Run {
  /** The key asked, `undefined` for a run started whatever came before. */
  key: string | undefined;
  /** Aborts it. */
  controller: AbortController;
  /** The delay before it starts, while it waits for it. */
  timer: ReturnType<typeof setTimeout> | undefined;
  /** It has started. */
  started: boolean;
  /** Waiting to start, or on its way. */
  pending: boolean;
  /** Settles once it is answered, failed or given up. */
  settled: Promise<void>;
  /**
   * Settles a run given up before it started.
   * @default undefined — it started at once
   */
  giveUp?: () => void;
}

/**
 * Slots of work, the latest ask of each winning.
 * @returns The slots.
 */
export function createLatestRuns(): LatestRuns {
  /** Each slot's latest run. */
  const runs = new Map<string, Run>();
  /** A slot's run on its way let finish, while its latest waits for it. */
  const finishing = new Map<string, Run>();

  function drop(slot: string): void {
    const latest = runs.get(slot);
    const before = finishing.get(slot);
    runs.delete(slot);
    finishing.delete(slot);
    if (latest !== undefined) stop(latest);
    if (before !== undefined) stop(before);
  }

  // What a new ask keeps of its slot's runs: with `keepRunning`, the run on
  // its way, let finish; every other run is stopped.
  function kept(slot: string, keepRunning: boolean): Run | undefined {
    const latest = runs.get(slot);
    const before = finishing.get(slot);
    if (!keepRunning) {
      drop(slot);
      return undefined;
    }
    if (before !== undefined) {
      if (latest !== undefined) stop(latest);
      return before;
    }
    if (latest?.started === true && latest.pending) {
      finishing.set(slot, latest);
      return latest;
    }
    if (latest !== undefined) stop(latest);
    return undefined;
  }

  function begin<TAnswer>(
    slot: string,
    key: string | undefined,
    task: (context: LatestRunContext) => Promise<TAnswer>,
    options: LatestRunOptions<TAnswer>,
  ): Promise<void> {
    const before = kept(slot, options.keepRunning ?? false);
    const run: Run = {
      key,
      controller: new AbortController(),
      timer: undefined,
      started: false,
      pending: true,
      settled: Promise.resolve(),
    };
    runs.set(slot, run);
    const current = () => runs.get(slot) === run;
    const start = (): Promise<void> => {
      run.timer = undefined;
      run.started = true;
      const { signal } = run.controller;
      return task({ signal, current }).then(
        (answer) => {
          if (current()) run.pending = false;
          else if (finishing.get(slot) !== run) return;
          options.onAnswer(answer);
        },
        (error: unknown) => {
          if (!current() || signal.aborted) return;
          run.pending = false;
          options.onFailure?.(error);
        },
      );
    };
    const { delayMs = 0 } = options;
    if (before === undefined && delayMs === 0) {
      run.settled = start();
      return run.settled;
    }
    run.settled = new Promise<void>((resolve) => {
      run.giveUp = resolve;
      const afterDelay = () => {
        if (!current()) return;
        if (finishing.get(slot) === before) finishing.delete(slot);
        if (delayMs === 0) {
          void start().then(resolve);
          return;
        }
        run.timer = setTimeout(() => {
          void start().then(resolve);
        }, delayMs);
      };
      if (before === undefined) afterDelay();
      else void before.settled.then(afterDelay);
    });
    return run.settled;
  }

  return {
    ask(slot, key, task, options) {
      const held = runs.get(slot);
      if (held?.key === key) return held.settled;
      const before = finishing.get(slot);
      if (before?.key === key) {
        // The run let finish answers it; what waited for it is given up.
        if (held !== undefined) stop(held);
        finishing.delete(slot);
        runs.set(slot, before);
        return before.settled;
      }
      return begin(slot, key, task, options);
    },
    replace: (slot, task, options) =>
      begin(slot, undefined, task, { ...options, keepRunning: false }),
    drop,
    keyOf: (slot) => runs.get(slot)?.key,
    pending: (slot) => runs.get(slot)?.pending ?? false,
    waiting: (slot) => {
      const run = runs.get(slot);
      return run !== undefined && run.pending && !run.started;
    },
    slots: () => [...runs.keys()],
  };
}

// Stop a run: one waiting to start is given up, one on its way aborted.
function stop(run: Run): void {
  if (run.timer !== undefined) clearTimeout(run.timer);
  run.timer = undefined;
  if (!run.started) run.giveUp?.();
  run.controller.abort();
}
