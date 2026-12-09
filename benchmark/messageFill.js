/**
 * A/B of how MessageCatalog.translate fills a message, in one process on the
 * same messages: react-cheminfo 0.158.0 (`eager`), which writes every value
 * through formatNumber before filling, against this change (`lazy`), which
 * writes only the values the message names, as it fills them. A message names
 * two placeholders, one a number; the values hold 3 entries, as most calls
 * pass, or 300, as a site does that hands every formula its prose may name
 * with each call (electrochemistry's catalogText). Reported in ns per message.
 *
 *   node benchmark/messageFill.js
 */

import { stdout, version } from 'node:process';

import Benchmark from 'benchmark';

const options = { minSamples: 30, maxTime: 5 };
const PLACEHOLDER = /\{(?<name>\w+)\}/g;
const MESSAGE_COUNT = 10_000;

const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });

function formatNumberEager(value) {
  return decimal.format(value);
}

function formatNumberLazy(value) {
  return decimal.format(value);
}

function writtenEager(values) {
  const text = {};
  for (const [name, value] of Object.entries(values)) {
    text[name] = typeof value === 'number' ? formatNumberEager(value) : value;
  }
  return text;
}

function fillEager(message, values) {
  const written = writtenEager(values);
  return message.replaceAll(PLACEHOLDER, (match, name) =>
    Object.hasOwn(written, name) ? String(written[name]) : match,
  );
}

function fillLazy(message, values) {
  return message.replaceAll(PLACEHOLDER, (match, name) => {
    if (!Object.hasOwn(values, name)) return match;
    const value = values[name];
    return typeof value === 'number' ? formatNumberLazy(value) : String(value);
  });
}

function valuesOf(size) {
  const values = { charge: 0.125, water: '{{H2O}}' };
  for (let i = 2; i < size; i++) {
    values[`formula${i}`] = `{{C${i}H${2 * i + 2}}}`;
  }
  return values;
}

const messages = new Array(MESSAGE_COUNT);
for (let i = 0; i < MESSAGE_COUNT; i++) {
  messages[i] = `Pass {charge} C through {water}, step ${i}.`;
}

function eagerOver(values) {
  return () => measure(values, fillEager);
}

function lazyOver(values) {
  return () => measure(values, fillLazy);
}

function measure(values, fill) {
  let length = 0;
  for (let i = 0; i < messages.length; i++) {
    length += fill(messages[i], values).length;
  }
  return length;
}

stdout.write(`node ${version}\n`);
for (const size of [3, 300]) {
  const values = valuesOf(size);
  const eager = eagerOver(values);
  const lazy = lazyOver(values);
  stdout.write(
    `${Object.keys(values).length} values: ${eager()} and ${lazy()} characters written\n`,
  );
  new Benchmark.Suite()
    .add(`eager, ${size} values`, eager, options)
    .add(`lazy, ${size} values`, lazy, options)
    .on('cycle', (event) => {
      const { target } = event;
      const perMessage = (target.stats.mean * 1e9) / MESSAGE_COUNT;
      stdout.write(
        `  ${target.name}: ${perMessage.toFixed(0)} ns per message ±${target.stats.rme.toFixed(1)}%\n`,
      );
    })
    .run();
}
