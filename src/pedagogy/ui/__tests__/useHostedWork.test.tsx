// @vitest-environment jsdom
import { act, useEffect } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import type { HostedWorkState } from '../useHostedWork.ts';
import { useHostedWork } from '../useHostedWork.ts';

let posted: unknown[];
let states: HostedWorkState[];

beforeEach(() => {
  posted = [];
  states = [];
  mountRoot();
});

afterEach(() => {
  unmountRoot();
  vi.unstubAllGlobals();
});

function Exam(props: { onWork: (work: HostedWorkState) => void }) {
  const { onWork } = props;
  const work = useHostedWork();
  useEffect(() => {
    onWork(work);
  });
  return null;
}

function open(): void {
  act(() => root.render(<Exam onWork={(work) => states.push(work)} />));
}

test('the work opens once the page around the exercise has answered', () => {
  const parent = { postMessage: (message: unknown) => posted.push(message) };
  vi.stubGlobal('parent', parent);
  open();

  expect(states.at(-1)?.status).toBe('waiting');

  const answer = new MessageEvent('message', {
    data: { type: 'cheminfo:work', answers: { C4H10O: ['CCCCO'] } },
    origin: 'https://lti.cheminfo.org',
  });
  Object.defineProperty(answer, 'source', { value: parent });
  act(() => {
    globalThis.dispatchEvent(answer);
  });

  expect(states.at(-1)?.status).toBe('open');
  expect(states.at(-1)?.answers).toStrictEqual({ C4H10O: ['CCCCO'] });

  states.at(-1)?.send({}, { answered: 0, total: 1 });

  expect(posted).toStrictEqual([
    { type: 'cheminfo:ready' },
    { type: 'cheminfo:answers', answers: {}, answered: 0, total: 1 },
  ]);
});

test('a page nobody frames says so', () => {
  open();

  expect(states.at(-1)?.status).toBe('alone');
});
