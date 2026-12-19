/**
 * The score and the answers of a page of exercises, told to the page that
 * frames it.
 *
 * The service that opens our pages from a learning platform listens, and
 * writes the score in the platform's gradebook (LTI 1.3). Anywhere else nobody
 * listens, so a site reports its score without knowing where it is framed.
 */

/** The type of the message {@link reportScore} posts. */
export const SCORE_TYPE = 'cheminfo:score';

/** Where a student stands on the exercises a link hands out. */
export interface ExerciseScore {
  /** The points earned. */
  scoreGiven: number;
  /** The points there are to earn, more than zero. */
  scoreMaximum: number;
  /** Whether the student has nothing left to do. */
  completed: boolean;
  /**
   * What the student answered, in the site's own format: anything JSON can
   * carry. Enough for the same site, opened on the same link, to correct it.
   */
  answers: object;
}

/** What {@link reportScore} posts. */
export interface ScoreMessage extends ExerciseScore {
  type: typeof SCORE_TYPE;
}

/**
 * Tell the page that frames this one what the student's score and answers are.
 *
 * - A page that is not framed posts nothing.
 * - Any page may frame ours and read the message, so it never says who the
 *   student is.
 * - The score comes from the student's browser, where it can be forged. It
 *   grades homework, not an exam.
 * @param score - The score, as it stands now.
 */
export function reportScore(score: ExerciseScore): void {
  const { parent } = globalThis;
  if (parent === undefined || parent === globalThis.self) return;
  const { scoreGiven, scoreMaximum, completed, answers } = score;
  const message: ScoreMessage = {
    type: SCORE_TYPE,
    scoreGiven,
    scoreMaximum,
    completed,
    answers,
  };
  parent.postMessage(message, '*');
}
