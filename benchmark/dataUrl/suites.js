// The suites of benchmark/dataUrl.js: the base64 writers at b99db92
// (today.js) against this change's (new.js), on J1's figure and its picture
// and on a small input (inputs.js). Every variant writes every input before
// any is timed — the picture as a view on a larger buffer, the small input in
// an array of its own, the figure's UTF-8 as a TextEncoder hands it over, and
// a view at an odd offset — and each case checks first that both write the
// same text, and prints it. No Node module is imported.

import { buildInputs } from './inputs.js';
import {
  bytesBase64New,
  bytesDataUrlNew,
  figureHtmlNew,
  svgDataUrlNew,
} from './new.js';
import {
  base64Today,
  bytesDataUrlToday,
  figureHtmlToday,
  svgDataUrlToday,
} from './today.js';

const MEASURE = { minSamples: 30, minTime: 1 };
const WARM_ROUNDS = 5;

/** The layout attributes of J1's picture on the clipboard: pngLayout's. */
const LAYOUT = ' width="2048" height="2048"';

/** The cases a run may be limited to, as the command line names them. */
export const CASE_KEYS = ['small', 'png', 'svg', 'clipboard'];

/**
 * Run the suites, printing one line per measurement.
 * @param {object} options - What the runtime offers.
 * @param {object} options.Benchmark - benchmark.js.
 * @param {(line: string) => void} options.print - Writes one line.
 * @param {string} options.environment - The runtime and its version.
 * @param {string[]} [options.only] - The cases timed, among CASE_KEYS; every one when left out. Every case is written in the warm-up all the same.
 */
export function runSuites({ Benchmark, print, environment, only = CASE_KEYS }) {
  const { svg, picture, small } = buildInputs();
  const utf8 = new TextEncoder().encode(svg);
  const odd = picture.subarray(3, 3 + 30_001);
  const cases = [
    {
      key: 'small',
      title: `bytesDataUrl of ${small.length} bytes in an array of their own`,
      unit: 'call',
      size: small.length,
      variants: [
        ['today: uint8-base64', () => bytesDataUrlToday(small, 'image/png')],
        ['new: bytesBase64', () => bytesDataUrlNew(small, 'image/png')],
      ],
    },
    {
      key: 'png',
      title: `bytesDataUrl of J1's figure's PNG, ${picture.length} bytes`,
      unit: 'picture',
      size: picture.length,
      variants: [
        ['today: uint8-base64', () => bytesDataUrlToday(picture, 'image/png')],
        ['new: bytesBase64', () => bytesDataUrlNew(picture, 'image/png')],
      ],
    },
    {
      key: 'svg',
      title: `svgDataUrl of J1's figure, ${svg.length} characters, ${utf8.length} bytes of UTF-8`,
      unit: 'figure',
      size: utf8.length,
      variants: [
        ['today: uint8-base64', () => svgDataUrlToday(svg)],
        ['new: bytesBase64', () => svgDataUrlNew(svg)],
      ],
    },
    {
      key: 'clipboard',
      title: `the clipboard's HTML of J1's figure, its PNG and its SVG, ${picture.length + utf8.length} bytes`,
      unit: 'figure',
      size: picture.length + utf8.length,
      variants: [
        ['today: uint8-base64', () => figureHtmlToday(picture, svg, LAYOUT)],
        ['new: bytesBase64', () => figureHtmlNew(picture, svg, LAYOUT)],
      ],
    },
  ];

  print(
    `dataUrl, ${environment}; the platform's Uint8Array#toBase64: ${typeof Uint8Array.prototype.toBase64 === 'function' ? 'yes' : 'no'}`,
  );
  for (let round = 0; round < WARM_ROUNDS; round++) {
    for (const { variants } of cases) {
      for (const [, write] of variants) write();
    }
    for (const bytes of [small, picture, utf8, odd]) {
      base64Today(bytes);
      bytesBase64New(bytes);
    }
  }
  const sameOdd = base64Today(odd) === bytesBase64New(odd);
  print(
    `a view at an odd offset, ${odd.length} bytes: the same in both: ${sameOdd}`,
  );
  if (!sameOdd) throw new Error('the variants disagree on a view');
  for (const item of cases) {
    if (only.includes(item.key)) timeCase(Benchmark, print, item);
  }
}

function timeCase(Benchmark, print, item) {
  const { title, unit, size, variants } = item;
  const answers = variants.map(([, write]) => write());
  const same = answers.every((answer) => answer === answers[0]);
  print(`${title}: ${show(answers[0])}; the same in both: ${same}`);
  if (!same) throw new Error(`${title}: the variants disagree`);
  const suite = new Benchmark.Suite();
  for (const [name, write] of variants) {
    suite.add(
      name,
      () => {
        globalThis.dataUrlSink = write();
      },
      MEASURE,
    );
  }
  suite.on('cycle', (event) => {
    const { name, stats } = event.target;
    const flag = stats.rme > 10 ? ' (above 10 %: not usable)' : '';
    print(
      `  ${name.padEnd(22)} ${duration(stats.mean).padStart(10)} per ${unit} ±${stats.rme.toFixed(1)} %${flag} (${stats.sample.length} samples), ${((stats.mean * 1e9) / size).toFixed(3)} ns per byte`,
    );
  });
  suite.run();
}

function show(text) {
  return `${text.length} characters, ${text.slice(0, 40)}…${text.slice(-24)}`;
}

// A duration in milliseconds, or in microseconds below one.
function duration(seconds) {
  return seconds < 1e-3
    ? `${(seconds * 1e6).toFixed(3)} µs`
    : `${(seconds * 1e3).toFixed(3)} ms`;
}
