// @vitest-environment jsdom
import { act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { NoResizeObserver } from '../../../__tests__/dom.ts';
import { host, mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import type { SettingsListProps } from '../SettingsList.tsx';
import { SettingsList } from '../SettingsList.tsx';
import type { ParameterSpec } from '../types.ts';

type Audience = 'school' | 'research';

const PARAMETERS: Array<ParameterSpec<Audience>> = [
  {
    key: 'width',
    label: 'Width',
    unit: 'mm',
    initial: 20,
    min: 1,
    max: 99,
    step: 1,
  },
  {
    key: 'rough',
    label: 'Roughness',
    initial: 1,
    min: 1,
    max: 9,
    step: 1,
    audience: 'research',
  },
  {
    key: 'coated',
    label: 'Coated',
    initial: 0,
    min: 0,
    max: 1,
    step: 1,
    toggle: true,
    group: 'At the start',
  },
];

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', NoResizeObserver);
  mountRoot();
});

afterEach(() => {
  unmountRoot();
  vi.unstubAllGlobals();
});

// A prop named `valueOf` cannot sit in a `Partial` of its props: every object
// already has one, and TypeScript compares the two.
function list(
  extra: Omit<Partial<SettingsListProps<Audience>>, 'valueOf'> = {},
  valueOf: SettingsListProps<Audience>['valueOf'] = () => undefined,
) {
  return (
    <SettingsList
      parameters={PARAMETERS}
      valueOf={valueOf}
      onChange={() => undefined}
      {...extra}
    />
  );
}

test('the settings come under their headings, a setting with no value at its initial one', () => {
  const html = renderToStaticMarkup(list());

  expect(html.indexOf('data-testid="value-width"')).toBeGreaterThan(0);
  expect(html.indexOf('data-testid="value-width"')).toBeLessThan(
    html.indexOf('data-testid="value-rough"'),
  );
  expect(html).toContain('value="20"');
  expect(html).toContain(
    '<h4 class="bench-settings__heading">At the start</h4>',
  );
  expect(html.match(/class="bench-settings__group"/g)).toHaveLength(2);
  expect(html).not.toContain('checked=""');
});

test('a value the piece holds is the one shown', () => {
  const html = renderToStaticMarkup(
    list({}, (key) => (key === 'coated' ? 1 : undefined)),
  );

  expect(html).toContain('checked=""');
});

test('an audience that is not offered is not listed', () => {
  const html = renderToStaticMarkup(
    list({ offers: (audience) => audience !== 'research' }),
  );

  expect(html).not.toContain('value-rough');
  expect(html).toContain('value-width');
});

test('what follows a setting is drawn right after it', () => {
  const html = renderToStaticMarkup(
    list({
      after: (parameter) =>
        parameter.key === 'width' ? <i id="after-width" /> : null,
    }),
  );

  expect(html.indexOf('value-width')).toBeLessThan(
    html.indexOf('id="after-width"'),
  );
  expect(html.indexOf('id="after-width"')).toBeLessThan(
    html.indexOf('value-rough'),
  );
});

test('a switch turned on says which setting it is, and its value', () => {
  const edits: Array<[string, number]> = [];
  act(() => {
    root.render(
      list({
        onChange: (key, value) => {
          edits.push([key, value]);
        },
      }),
    );
  });
  const box = host.querySelector<HTMLInputElement>('input[type="checkbox"]');
  act(() => {
    box?.click();
  });

  expect(edits).toStrictEqual([['coated', 1]]);
});
