/**
 * A/B of the SVG readers a figure is read back with, in one process on the
 * same text: react-cheminfo at da79f4c (svgTag/today.js) against this
 * change (svgTag/new.js), whose svgTagById finds a tag by its id searching
 * forward rather than by a pattern that runs to the end of the tag and back,
 * and whose unescapeXml returns text holding no `&` as it is. Timed on the
 * figure the image site saves for J1, its picture a data: URL of 6.57 M
 * characters, as one-byte and as two-byte text (svgTag/figure.js): the site's
 * reading of that picture, the tag alone, and svgAttribute of its href; then
 * unescapeXml over 20 000 attribute values of a drawing, with and without
 * entities.
 *
 *   node benchmark/svgTag.js [case...]
 *   bun benchmark/svgTag.js [case...]
 *
 * The cases (svgTag/suites.js): picture, tag, href, values; all of them when
 * none is named.
 */

import { argv, stdout, version, versions } from 'node:process';

import Benchmark from 'benchmark';

import { CASE_KEYS, runSuites } from './svgTag/suites.js';

const named = argv.slice(2);

runSuites({
  Benchmark,
  print: (line) => stdout.write(`${line}\n`),
  environment:
    versions.bun === undefined ? `node ${version}` : `bun ${versions.bun}`,
  only: named.length > 0 ? named : CASE_KEYS,
});
