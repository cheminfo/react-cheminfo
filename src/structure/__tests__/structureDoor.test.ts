import { resolve } from 'node:path';

import { expect, test } from 'vitest';

import { staticGraph } from '../../build/vite/__tests__/importGraph.ts';

const ENTRY = resolve(import.meta.dirname, '../../structure.ts');

// A Web Worker imports this door for its molfile helpers, and the Markdown
// renderer's entity decoder writes to the page's document as it loads, in a
// browser: a worker importing it would die before its first message.
test('importing react-cheminfo/structure loads no Markdown renderer, so a worker can', () => {
  const offenders: string[] = [];
  for (const [file, specifiers] of staticGraph(ENTRY)) {
    if (specifiers.includes('react-markdown')) offenders.push(file);
  }

  expect(offenders).toStrictEqual([]);
});
