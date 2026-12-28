import { expect, test } from 'vitest';

import type { ParameterSpec } from '../types.ts';
import type { SettingsRun } from '../visibleGroups.ts';
import { visibleGroups } from '../visibleGroups.ts';

type Audience = 'school' | 'research';

function setting(
  key: string,
  extra: Partial<ParameterSpec<Audience>> = {},
): ParameterSpec<Audience> {
  return {
    key,
    label: key,
    initial: 0,
    min: 0,
    max: 10,
    step: 1,
    ...extra,
  };
}

function keysOf(runs: Array<SettingsRun<Audience>>): Array<[string, string[]]> {
  return runs.map((run) => [
    run.group,
    run.parameters.map((parameter) => parameter.key),
  ]);
}

function school(audience: Audience | undefined): boolean {
  return audience !== 'research';
}

test('settings that share a heading are one run, and a heading that returns starts another', () => {
  const runs = visibleGroups(
    [
      setting('size'),
      setting('volume'),
      setting('solute2', { group: 'More' }),
      setting('air', { group: 'More' }),
      setting('vessel'),
    ],
    {},
  );

  expect(keysOf(runs)).toStrictEqual([
    ['', ['size', 'volume']],
    ['More', ['solute2', 'air']],
    ['', ['vessel']],
  ]);
});

test('a setting the others do not call for is left out, and its neighbours join', () => {
  const runs = visibleGroups(
    [
      setting('kind'),
      setting('width', { shown: (values) => values.kind === 0 }),
      setting('radius', { shown: (values) => values.kind === 1 }),
      setting('depth'),
    ],
    { kind: 1 },
  );

  expect(keysOf(runs)).toStrictEqual([['', ['kind', 'radius', 'depth']]]);
});

test('a setting that only applies under some values of another is listed under those', () => {
  const parameters = [
    setting('shape'),
    setting('deviation', { shownWhen: { key: 'shape', values: [2] } }),
  ];

  expect(keysOf(visibleGroups(parameters, { shape: 1 }))).toStrictEqual([
    ['', ['shape']],
  ]);
  expect(keysOf(visibleGroups(parameters, { shape: 2 }))).toStrictEqual([
    ['', ['shape', 'deviation']],
  ]);
});

test('a setting of an audience that is not offered is left out, one naming none is kept', () => {
  const parameters = [
    setting('width'),
    setting('roughness', { audience: 'research' }),
    setting('coating', { audience: 'school', group: 'At the start' }),
  ];

  expect(keysOf(visibleGroups(parameters, {}, school))).toStrictEqual([
    ['', ['width']],
    ['At the start', ['coating']],
  ]);
  expect(keysOf(visibleGroups(parameters, {}))).toStrictEqual([
    ['', ['width', 'roughness']],
    ['At the start', ['coating']],
  ]);
});

test('no settings, no runs', () => {
  expect(visibleGroups([], {})).toStrictEqual([]);
});
