import { afterEach, expect, test, vi } from 'vitest';

import { reportScore } from '../score.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

test('a framed page posts its score and its answers, and nothing beside them', () => {
  const postMessage = vi.fn();
  vi.stubGlobal('self', globalThis);
  vi.stubGlobal('parent', { postMessage });
  const score = {
    scoreGiven: 3,
    scoreMaximum: 7,
    completed: false,
    answers: [{ id: 'first', tries: [4, 2] }],
  };

  reportScore({ ...score, student: 'Jane Doe' } as typeof score);

  expect(postMessage.mock.calls).toStrictEqual([
    [
      {
        type: 'cheminfo:score',
        scoreGiven: 3,
        scoreMaximum: 7,
        completed: false,
        answers: [{ id: 'first', tries: [4, 2] }],
      },
      '*',
    ],
  ]);
});

test('a page opened on its own, and a server, post nothing', () => {
  const postMessage = vi.fn();
  const page = { postMessage };
  const score = {
    scoreGiven: 1,
    scoreMaximum: 1,
    completed: true,
    answers: [],
  };
  vi.stubGlobal('self', page);
  vi.stubGlobal('parent', page);

  reportScore(score);

  expect(postMessage).not.toHaveBeenCalled();

  vi.unstubAllGlobals();

  expect(() => {
    reportScore(score);
  }).not.toThrow();
});
