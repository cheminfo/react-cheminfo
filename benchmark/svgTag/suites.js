// The suites of benchmark/svgTag.js: the SVG readers at da79f4c (today.js)
// against this change's (new.js), on J1's figure as one-byte and as two-byte
// text and on a drawing's attribute values (figure.js). Every variant reads
// every input before any is timed; each case checks first that both give the
// same answer, and prints it. No Node module is imported.

import { buildFigures, drawingValues } from './figure.js';
import {
  readFigurePictureNew,
  svgAttributeNew,
  svgTagByIdNew,
  unescapeXmlNew,
} from './new.js';
import {
  rasterTagToday,
  readFigurePictureToday,
  svgAttributeToday,
  unescapeXmlToday,
} from './today.js';

const MEASURE = { minSamples: 30, minTime: 1 };
const WARM_ROUNDS = 5;

/** The cases a run may be limited to, as the command line names them. */
export const CASE_KEYS = ['picture', 'tag', 'href', 'values'];

/**
 * Run the suites, printing one line per measurement.
 * @param {object} options - What the runtime offers.
 * @param {object} options.Benchmark - benchmark.js.
 * @param {(line: string) => void} options.print - Writes one line.
 * @param {string} options.environment - The runtime and its version.
 * @param {string[]} [options.only] - The cases timed, among CASE_KEYS; every one when left out. Every case is read in the warm-up all the same.
 */
export function runSuites({ Benchmark, print, environment, only = CASE_KEYS }) {
  const figures = buildFigures();
  const values = drawingValues();
  const cases = [];
  for (const [kind, svg] of Object.entries(figures)) {
    const tag = rasterTagToday(svg) ?? '';
    cases.push(
      {
        key: 'picture',
        title: `the site's picture read from J1's figure, ${kind}`,
        unit: 'figure',
        size: svg.length,
        variants: [
          ['today: its pattern', () => readFigurePictureToday(svg)],
          ['new: svgTagById, no-& path', () => readFigurePictureNew(svg)],
        ],
        show: showPicture,
      },
      {
        key: 'tag',
        title: `the picture's tag, ${kind}`,
        unit: 'figure',
        size: svg.length,
        variants: [
          ['today: its pattern', () => rasterTagToday(svg)],
          ['new: svgTagById', () => svgTagByIdNew(svg, 'image', 'raster')],
        ],
        show: showText,
      },
      {
        key: 'href',
        title: `svgAttribute(tag, 'href'), ${kind}`,
        unit: 'tag',
        size: tag.length,
        variants: [
          ['today: unescapeXml reads it', () => svgAttributeToday(tag, 'href')],
          ['new: no & in it', () => svgAttributeNew(tag, 'href')],
        ],
        show: showText,
      },
    );
  }
  for (const [kind, list] of Object.entries(values)) {
    cases.push({
      key: 'values',
      title: `unescapeXml over a drawing's attribute values, ${kind}`,
      unit: `${list.length} values`,
      size: list.length,
      perElement: 'value',
      variants: [
        ['today', () => readAll(unescapeXmlToday, list)],
        ['new', () => readAll(unescapeXmlNew, list)],
      ],
      show: (length) => `${length} characters read back`,
    });
  }

  print(`svgTag, ${environment}`);
  for (let round = 0; round < WARM_ROUNDS; round++) {
    for (const { variants } of cases) {
      for (const [, read] of variants) read();
    }
  }
  for (const item of cases) {
    if (only.includes(item.key)) timeCase(Benchmark, print, item);
  }
}

function timeCase(Benchmark, print, item) {
  const { title, unit, size, perElement = 'character', variants, show } = item;
  const answers = variants.map(([, read]) => read());
  const same = answers.every((answer) => isSame(answer, answers[0]));
  print(`${title}: ${show(answers[0])}; the same in both: ${same}`);
  if (!same) throw new Error(`${title}: the variants disagree`);
  const suite = new Benchmark.Suite();
  for (const [name, read] of variants) {
    suite.add(
      name,
      () => {
        globalThis.svgTagSink = read();
      },
      MEASURE,
    );
  }
  suite.on('cycle', (event) => {
    const { name, stats } = event.target;
    const flag = stats.rme > 10 ? ' (above 10 %: not usable)' : '';
    print(
      `  ${name.padEnd(30)} ${(stats.mean * 1e3).toFixed(3).padStart(10)} ms per ${unit} ±${stats.rme.toFixed(1)} %${flag} (${stats.sample.length} samples), ${((stats.mean * 1e9) / size).toFixed(3)} ns per ${perElement}`,
    );
  });
  suite.run();
}

// Every value read back, and the characters that came back.
function readAll(unescape, list) {
  let length = 0;
  for (let index = 0; index < list.length; index++) {
    length += unescape(list[index]).length;
  }
  return length;
}

function isSame(answer, other) {
  if (typeof answer !== 'object' || answer === null) return answer === other;
  return (
    answer.href === other.href &&
    answer.width === other.width &&
    answer.height === other.height &&
    answer.scale === other.scale
  );
}

function showPicture(picture) {
  if (picture === undefined) return 'no picture';
  const { href, width, height, scale } = picture;
  return `${width} × ${height}, scale ${scale}, href of ${href.length} characters ending ${href.slice(-12)}`;
}

function showText(text) {
  if (text === undefined) return 'none';
  return `${text.length} characters, ${text.slice(0, 24)}…${text.slice(-24)}`;
}
