import { resolve } from 'node:path';

import { expect, test } from 'vitest';

import { staticGraph } from '../../build/vite/__tests__/importGraph.ts';

const ENTRY = resolve(import.meta.dirname, '../../core.ts');

// Vite emits OpenChemLib's 1.3 MB resources file as soon as the package is in
// the module graph, used or not, so a site importing `react-cheminfo/core` for
// its number formatting would ship it.
test('importing react-cheminfo/core reaches no OpenChemLib', () => {
  const offenders: string[] = [];
  for (const [file, specifiers] of staticGraph(ENTRY)) {
    for (const specifier of specifiers) {
      if (specifier === 'openchemlib' || specifier.startsWith('openchemlib/')) {
        offenders.push(file);
      }
    }
  }

  expect(offenders).toStrictEqual([]);
});
