import { useEffect } from 'react';

import type { ExerciseScore } from '../core/score.ts';
import { reportScore } from '../core/score.ts';

/**
 * Report the score of a page of exercises with {@link reportScore}: when the
 * page opens, and each time the score or the answers change.
 *
 * The score of work found in the browser is reported too, so a student whose
 * score did not go through opens the page again to send it.
 * @param score - The score, or `null` while there is none: the exercises are
 * loading, or the student has not started. A page opened and left then gives
 * no grade, rather than a zero.
 */
export function useReportScore(score: ExerciseScore | null): void {
  // Compared as text, for a page writes its answers anew at each render.
  const written = score === null ? null : JSON.stringify(score);

  useEffect(() => {
    if (written === null) return;
    reportScore(JSON.parse(written) as ExerciseScore);
  }, [written]);
}
