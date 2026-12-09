import { expect, test, vi } from 'vitest';

import { yieldToBrowser } from '../chunks.ts';
import { serveWorkerRequests } from '../serveWorkerRequests.ts';

import { FakeScope } from './fakeScope.ts';

test('a worker that strips its global scope once it is served still answers', async () => {
  const scope = new FakeScope();
  serveWorkerRequests((value: number) => value * 2, { scope });
  vi.stubGlobal('MessageChannel', undefined);
  vi.stubGlobal('setTimeout', undefined);
  try {
    scope.send({ id: 1, request: 21 });

    await vi.waitFor(() => {
      expect(scope.posted).toHaveLength(1);
    });
  } finally {
    vi.unstubAllGlobals();
  }

  expect(scope.posted).toStrictEqual([{ id: 1, ok: true, response: 42 }]);
});

test('a scope with neither a channel nor a timeout still ends its turn', async () => {
  vi.stubGlobal('MessageChannel', undefined);
  vi.stubGlobal('setTimeout', undefined);
  try {
    await expect(yieldToBrowser()).resolves.toBeUndefined();
  } finally {
    vi.unstubAllGlobals();
  }
});
