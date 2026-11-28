/** What a run of {@link LatestRuns} is handed. */
export interface LatestRunContext {
  /** Aborted once a newer run of its slot replaces it, or the slot is dropped. */
  signal: AbortSignal;
  /**
   * Whether the run is still its slot's latest: its progress is told only
   * while it is.
   * @returns `true` until a newer run is asked or the slot is dropped.
   */
  current: () => boolean;
}

/** How a run of {@link LatestRuns} is started and told of. */
export interface LatestRunOptions<TAnswer> {
  /**
   * How long the ask must stay the slot's latest before the run starts: a
   * field being typed into, a slider dragged, asks once it rests.
   * @default 0 — at once
   */
  delayMs?: number;
  /**
   * Let the slot's run on its way finish rather than abort it: its answer is
   * still told, and this run starts once it has settled (then waits its
   * delay). For asks that move along what plays — a movie's next frame —, so
   * a slot slower than the frames still answers some of them rather than
   * none. An ask made meanwhile takes this one's place: only the latest
   * waits.
   * @default false — the run on its way is aborted
   */
  keepRunning?: boolean;
  /** The run's answer, while it is its slot's latest or is let finish. */
  onAnswer: (answer: TAnswer) => void;
  /**
   * The run failed, while it is its slot's latest and was not aborted.
   * @default ignored
   */
  onFailure?: (error: unknown) => void;
}

/** Slots of work, the latest ask of each winning. */
export interface LatestRuns {
  /**
   * Ask a slot for a key: nothing new when it is the key asked last, or the
   * key of the run let finish (`keepRunning`), which then answers it;
   * otherwise the run on its way is aborted — or let finish — and this one
   * started.
   * @param slot - The slot.
   * @param key - What identifies what is asked.
   * @param task - The work, started with its context.
   * @param options - See {@link LatestRunOptions}.
   * @returns When the slot's run for that key has settled: answered, failed,
   *   or given up for a newer one.
   */
  ask: <TAnswer>(
    slot: string,
    key: string,
    task: (context: LatestRunContext) => Promise<TAnswer>,
    options: LatestRunOptions<TAnswer>,
  ) => Promise<void>;
  /**
   * Start a slot's run whatever it asked before — an opening asked again opens
   * again —, aborting the runs on their way. The slot then has no key: an ask
   * of any key replaces the run too.
   * @param slot - The slot.
   * @param task - The work, started with its context.
   * @param options - See {@link LatestRunOptions}.
   * @returns When the run has settled: answered, failed, or given up for a
   *   newer one.
   */
  replace: <TAnswer>(
    slot: string,
    task: (context: LatestRunContext) => Promise<TAnswer>,
    options: LatestRunOptions<TAnswer>,
  ) => Promise<void>;
  /**
   * Abort a slot's runs and forget its key.
   * @param slot - The slot.
   */
  drop: (slot: string) => void;
  /**
   * The key a slot asked last.
   * @param slot - The slot.
   * @returns The key, or `undefined` for a slot never asked or dropped.
   */
  keyOf: (slot: string) => string | undefined;
  /**
   * Whether a slot's latest run is waiting to start or on its way.
   * @param slot - The slot.
   * @returns `true` until it is answered or fails.
   */
  pending: (slot: string) => boolean;
  /**
   * Whether a slot's latest run is still waiting to start — for its delay,
   * or for the run let finish before it —: asked, not yet on its way.
   * @param slot - The slot.
   * @returns `true` until it starts, is given up or the slot is dropped.
   */
  waiting: (slot: string) => boolean;
  /**
   * The slots asked and not dropped.
   * @returns Their names.
   */
  slots: () => string[];
}
