// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import type { ExerciseScore } from '../../core/score.ts';
import { useReportScore } from '../useReportScore.ts';

let posted: unknown[];

beforeEach(() => {
  posted = [];
  vi.stubGlobal('parent', {
    postMessage: (message: unknown) => posted.push(message),
  });
  mountRoot();
});

afterEach(() => {
  unmountRoot();
  vi.unstubAllGlobals();
});

function Series(props: { score: ExerciseScore | null }) {
  useReportScore(props.score);
  return null;
}

function show(score: ExerciseScore | null): void {
  act(() => root.render(<Series score={score} />));
}

test('a score is reported when it changes, not each time the page renders', () => {
  show(null);

  expect(posted).toStrictEqual([]);

  const wrong = { scoreGiven: 0, scoreMaximum: 2, completed: false };
  const solved = { scoreGiven: 2, scoreMaximum: 2, completed: true };
  show({ ...wrong, answers: [[5]] });
  show({ ...wrong, answers: [[5]] });
  show({ ...solved, answers: [[5, 3], [1]] });
  show(null);

  expect(posted).toStrictEqual([
    { type: 'cheminfo:score', ...wrong, answers: [[5]] },
    { type: 'cheminfo:score', ...solved, answers: [[5, 3], [1]] },
  ]);
});

test('another answer is reported when it earns nothing more', () => {
  const wrong = { scoreGiven: 0, scoreMaximum: 2, completed: false };
  show({ ...wrong, answers: [[5]] });
  show({ ...wrong, answers: [[5, 4]] });

  expect(posted).toStrictEqual([
    { type: 'cheminfo:score', ...wrong, answers: [[5]] },
    { type: 'cheminfo:score', ...wrong, answers: [[5, 4]] },
  ]);
});
