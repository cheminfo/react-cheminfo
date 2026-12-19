import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { HostedWork } from '../hostedWork.ts';
import { openHostedWork, readWorkMode } from '../hostedWork.ts';

type Listener = (event: unknown) => void;

let listeners: Set<Listener>;
let parent: { postMessage: ReturnType<typeof vi.fn> };
let opened: unknown[];
let work: HostedWork | null;

beforeEach(() => {
  listeners = new Set();
  parent = { postMessage: vi.fn() };
  opened = [];
  vi.stubGlobal('self', globalThis);
  vi.stubGlobal('parent', parent);
  vi.stubGlobal('location', { origin: 'https://isomers.cheminfo.org' });
  vi.stubGlobal('addEventListener', (_type: string, listener: Listener) =>
    listeners.add(listener),
  );
  vi.stubGlobal('removeEventListener', (_type: string, listener: Listener) =>
    listeners.delete(listener),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function open(): void {
  work = openHostedWork((answers) => opened.push(answers));
}

function receive(
  data: unknown,
  origin = 'https://lti.cheminfo.org',
  source: unknown = parent,
): void {
  for (const listener of listeners) listener({ data, origin, source });
}

test('the two modes are read, and anything else is an ordinary page', () => {
  expect(readWorkMode('exam')).toBe('exam');
  expect(readWorkMode('review')).toBe('review');
  expect(readWorkMode('toString')).toBeNull();
  expect(readWorkMode(null)).toBeNull();
});

test('the work is asked for, and the answers go to the page that gave it', () => {
  open();

  expect(parent.postMessage.mock.calls).toStrictEqual([
    [{ type: 'cheminfo:ready' }, '*'],
  ]);

  work?.send(['lost'], { answered: 1, total: 2 });

  expect(parent.postMessage).toHaveBeenCalledOnce();

  receive({ type: 'cheminfo:work', answers: ['CCO'] });
  work?.send(['CCO', 'COC'], { answered: 2, total: null });

  expect(opened).toStrictEqual([['CCO']]);
  expect(parent.postMessage.mock.calls[1]).toStrictEqual([
    {
      type: 'cheminfo:answers',
      answers: ['CCO', 'COC'],
      answered: 2,
      total: null,
    },
    'https://lti.cheminfo.org',
  ]);
});

test('a first opening has no answers, and a second message changes nothing', () => {
  open();
  receive({ type: 'cheminfo:work' });
  receive({ type: 'cheminfo:work', answers: ['late'] });

  expect(opened).toStrictEqual([null]);
});

test.each([
  ['a page that is not ours', 'https://cheminfo.org.example.com'],
  [
    'a page without encryption',
    'https://lti.cheminfo.org'.replace('https', 'http'),
  ],
  ['this machine, for a published page', 'http://localhost:11218'],
  ['a page without an origin', 'null'],
])('%s is not given the work', (_name, origin) => {
  open();
  receive({ type: 'cheminfo:work', answers: null }, origin);
  work?.send(['CCO'], { answered: 1, total: 1 });

  expect(opened).toStrictEqual([]);
  expect(parent.postMessage).toHaveBeenCalledOnce();
});

test('another window, and another message, are ignored', () => {
  open();
  receive({ type: 'cheminfo:work' }, 'https://lti.cheminfo.org', {});
  receive({ type: 'cheminfo:score' });
  receive('cheminfo:work');

  expect(opened).toStrictEqual([]);
});

test('in development, both pages are served by this machine', () => {
  vi.stubGlobal('location', { origin: 'http://localhost:31229' });
  open();
  receive({ type: 'cheminfo:work', answers: 1 }, 'http://localhost:11218');

  expect(opened).toStrictEqual([1]);
});

test('closing stops listening', () => {
  open();
  work?.close();

  expect(listeners.size).toBe(0);
});

test('a page nobody frames has no work to ask for', () => {
  vi.stubGlobal('parent', globalThis);
  open();

  expect(work).toBeNull();
  expect(listeners.size).toBe(0);
});
