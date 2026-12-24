import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test } from 'vitest';

import { staticGraph } from '../../build/vite/__tests__/importGraph.ts';

const ENTRY = resolve(import.meta.dirname, '../../server.ts');

const PEERS = new Set([
  'fastify',
  '@fastify/static',
  '@fastify/type-provider-typebox',
  'react',
  'react-dom',
  'vite',
  'fastify-apache-logs',
  'service-accounts-backend',
  'service-monitor-backend',
]);

/** What `operations` of `toolSiteServer` asks the site to install. */
const OPERATIONS_PEERS = [
  'fastify-apache-logs',
  'service-accounts-backend',
  'service-monitor-backend',
];

test('importing react-cheminfo/server loads no optional peer', () => {
  const graph = staticGraph(ENTRY);
  const offenders: string[] = [];
  for (const [file, specifiers] of graph) {
    for (const specifier of specifiers) {
      if (PEERS.has(specifier)) offenders.push(`${file}: ${specifier}`);
    }
  }

  expect(graph.has(resolve(import.meta.dirname, '../spaSite.ts'))).toBe(true);
  expect(graph.has(resolve(import.meta.dirname, '../toolSiteServer.ts'))).toBe(
    true,
  );
  // fastify and @fastify/static are imported on the first call, and the
  // TypeBox provider only ever as a type.
  expect(offenders).toStrictEqual([]);
});

test('what the server imports on its first call is a dependency, but for the operator’s packages', () => {
  const manifest = JSON.parse(
    readFileSync(resolve(import.meta.dirname, '../../../package.json'), 'utf8'),
  ) as {
    dependencies?: Record<string, string>;
    peerDependenciesMeta?: Record<string, { optional?: boolean }>;
  };
  const onFirstCall = new Set<string>();
  for (const file of staticGraph(ENTRY).keys()) {
    const imports = readFileSync(file, 'utf8').matchAll(
      /\bimport\(\s*'(?<specifier>[^'.][^']*)'\s*\)/gu,
    );
    for (const match of imports) {
      onFirstCall.add((match.groups as { specifier: string }).specifier);
    }
  }

  // A workspace repository hoists react-cheminfo to its root and may keep an
  // optional peer under one workspace, where this import cannot reach it.
  expect([...onFirstCall].toSorted()).toStrictEqual([
    '@fastify/static',
    'fastify',
    ...OPERATIONS_PEERS,
  ]);
  expect(
    [...onFirstCall]
      .filter((name) => !(name in (manifest.dependencies ?? {})))
      .toSorted(),
  ).toStrictEqual(OPERATIONS_PEERS);
  expect(
    OPERATIONS_PEERS.filter(
      (name) => manifest.peerDependenciesMeta?.[name]?.optional !== true,
    ),
  ).toStrictEqual([]);
});
