import { useCallback, useEffect, useRef, useState } from 'react';

import type { HostedWork, WorkProgress } from '../core/hostedWork.ts';
import { openHostedWork } from '../core/hostedWork.ts';

/** The work of a student, as the page around the exercise keeps it. */
export interface HostedWorkState {
  /**
   * - `waiting`: the page around the exercise has not answered yet.
   * - `alone`: no page frames the exercise, so nobody keeps the work.
   * - `open`: `answers` holds the work, and `send` keeps it.
   */
  status: 'waiting' | 'alone' | 'open';
  /** The answers found when the exercise opened; `null` when there are none. */
  answers: unknown;
  /** Keep the answers as they stand now. */
  send: (answers: unknown, progress: WorkProgress) => void;
}

/**
 * Open the work the page around this exercise keeps, for a link with
 * `work=exam` or `work=review`.
 * @returns The work, and how to keep it.
 */
export function useHostedWork(): HostedWorkState {
  const [opened, setOpened] = useState<{ answers: unknown } | null>(null);
  const [alone] = useState(
    () =>
      globalThis.parent === undefined || globalThis.parent === globalThis.self,
  );
  const line = useRef<HostedWork | null>(null);

  useEffect(() => {
    const work = openHostedWork((answers) => setOpened({ answers }));
    line.current = work;
    return () => {
      line.current = null;
      work?.close();
    };
  }, []);

  const send = useCallback((answers: unknown, progress: WorkProgress) => {
    line.current?.send(answers, progress);
  }, []);

  return {
    status: alone ? 'alone' : opened === null ? 'waiting' : 'open',
    answers: opened?.answers ?? null,
    send,
  };
}
