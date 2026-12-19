/**
 * The work of a student, kept by the page that frames the exercise.
 *
 * A link with `work=exam` opens an exercise that corrects nothing and hands
 * every answer to the page around it. The same link with `work=review` opens
 * the exercise again on those answers, corrected, and reports their score with
 * `reportScore`.
 *
 * - The exercise says it is ready, and the page around it answers with the
 *   work done so far. Only then does anything else leave the exercise.
 * - Answers go to that page alone, and only when it is one of ours.
 * - The exercise itself keeps nothing. The page around it decides where the work
 *   is kept, and until when.
 */

import { isRecord } from '../../values/core/values.ts';

/** The parameter of a link that says how its exercise is opened. */
export const WORK_PARAM = 'work';

/** How an exercise is opened when the page around it keeps the work. */
export const WORK_MODES = ['exam', 'review'] as const;

/** `exam` takes answers and corrects nothing; `review` shows them corrected. */
export type WorkMode = (typeof WORK_MODES)[number];

/** Says the exercise listens; carries nothing. */
export const READY_TYPE = 'cheminfo:ready';

/** Brings the work done so far to the exercise. */
export const WORK_TYPE = 'cheminfo:work';

/** Brings the answers of the student to the page around the exercise. */
export const ANSWERS_TYPE = 'cheminfo:answers';

/** How far a student is. It never says whether an answer is right. */
export interface WorkProgress {
  /** The questions that have an answer. */
  answered: number;
  /** The questions there are; `null` when saying it would help the student. */
  total: number | null;
}

/** What an exercise sends each time an answer changes. */
export interface AnswersMessage extends WorkProgress {
  type: typeof ANSWERS_TYPE;
  /** The answers, in the format of the site. JSON values alone. */
  answers: unknown;
}

/** What the page around an exercise answers it with. */
export interface WorkMessage {
  type: typeof WORK_TYPE;
  /** The answers as the exercise last sent them; `null` when there are none. */
  answers: unknown;
}

/** The exercise's end of the line to the page around it. */
export interface HostedWork {
  /**
   * Send the answers as they stand now. Does nothing before the page around
   * the exercise has answered.
   */
  send: (answers: unknown, progress: WorkProgress) => void;
  /** Stop listening. */
  close: () => void;
}

/**
 * Read how a link opens its exercise.
 * @param value - The parameter, as the address carries it.
 * @returns The mode, or `null` for an exercise that keeps its own work.
 */
export function readWorkMode(
  value: string | null | undefined,
): WorkMode | null {
  return WORK_MODES.find((mode) => mode === value) ?? null;
}

/**
 * Ask the page around this one for the work done so far.
 * @param onOpen - Given the answers, once; `null` when there are none yet.
 * @returns The line the answers are sent through, or `null` when no page
 * frames this one.
 */
export function openHostedWork(
  onOpen: (answers: unknown) => void,
): HostedWork | null {
  const { parent } = globalThis;
  if (parent === undefined || parent === globalThis.self) return null;
  let host: string | null = null;

  function listen(event: MessageEvent): void {
    const { data, origin, source } = event;
    if (host !== null || source !== parent || !isOurOrigin(origin)) return;
    if (!isRecord(data) || data.type !== WORK_TYPE) return;
    host = origin;
    onOpen(data.answers ?? null);
  }

  globalThis.addEventListener('message', listen);
  // Any page may frame this one and read this: it says nothing.
  parent.postMessage({ type: READY_TYPE }, '*');
  return {
    send: (answers, { answered, total }) => {
      if (host === null) return;
      const message: AnswersMessage = {
        type: ANSWERS_TYPE,
        answers,
        answered,
        total,
      };
      parent.postMessage(message, host);
    },
    close: () => globalThis.removeEventListener('message', listen),
  };
}

const LOOPBACK = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/;

/**
 * Whether an origin may be given the answers of a student: a site of the
 * family, or this machine when the exercise is served by it too.
 * @param origin - The origin of the page around this one.
 * @returns Whether it is ours.
 */
function isOurOrigin(origin: string): boolean {
  if (/^https:\/\/(?:[a-z\d-]+\.)*cheminfo\.org$/.test(origin)) return true;
  return LOOPBACK.test(origin) && LOOPBACK.test(globalThis.location.origin);
}
