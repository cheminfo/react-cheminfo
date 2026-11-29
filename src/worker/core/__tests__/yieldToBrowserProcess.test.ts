import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { execPath } from 'node:process';
import { pathToFileURL } from 'node:url';

import { expect, test } from 'vitest';

const CHUNKS = pathToFileURL(join(import.meta.dirname, '..', 'chunks.ts')).href;

test('without a page, the turns leave nothing holding a Node process open once they have served', () => {
  // A port left listening would keep the process alive: it would never end.
  const script = [
    `const { yieldToBrowser } = await import(${JSON.stringify(CHUNKS)});`,
    'await yieldToBrowser();',
    'await Promise.all([yieldToBrowser(), yieldToBrowser()]);',
    "process.stdout.write('handed back three times');",
  ].join('\n');
  const run = spawnSync(execPath, ['--input-type=module', '--eval', script], {
    encoding: 'utf8',
    timeout: 20_000,
  });

  expect([run.status, run.signal, run.stdout]).toStrictEqual([
    0,
    null,
    'handed back three times',
  ]);
});
