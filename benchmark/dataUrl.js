/**
 * A/B of the base64 a figure is written in, in one process on the same
 * bytes: react-cheminfo at b99db92 (dataUrl/today.js), uint8-base64's table
 * encoder with its bytes decoded as text, against this change (dataUrl/new.js),
 * whose bytesBase64 hands the bytes to the platform's own encoder,
 * Uint8Array#toBase64, where there is one. Timed on what the image site writes
 * for J1 (dataUrl/inputs.js): its figure's picture, a PNG of 4 930 655 bytes,
 * as a data: URL; its figure, an SVG of 6 643 965 characters, as one; the
 * clipboard's HTML of that figure, both in base64; and 10 000 bytes as a
 * data: URL.
 *
 *   node benchmark/dataUrl.js [case...]
 *   bun benchmark/dataUrl.js [case...]
 *
 * The cases (dataUrl/suites.js): small, png, svg, clipboard; all of them when
 * none is named.
 */

import { argv, stdout, version, versions } from 'node:process';

import Benchmark from 'benchmark';

import { CASE_KEYS, runSuites } from './dataUrl/suites.js';

const named = argv.slice(2);

runSuites({
  Benchmark,
  print: (line) => stdout.write(`${line}\n`),
  environment:
    versions.bun === undefined ? `node ${version}` : `bun ${versions.bun}`,
  only: named.length > 0 ? named : CASE_KEYS,
});
