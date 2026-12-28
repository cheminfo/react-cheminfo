// @vitest-environment jsdom
import type { ReactElement } from 'react';
import { act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { NoResizeObserver, typeInto } from '../../../__tests__/dom.ts';
import { host, mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import {
  cardsAfterTheDelay,
  cross,
} from '../../../help/ui/__tests__/pointerCrossing.ts';
import type { ParameterFieldProps } from '../ParameterField.tsx';
import { ParameterField } from '../ParameterField.tsx';
import type { ParameterSpec } from '../types.ts';

const FOCAL: ParameterSpec = {
  key: 'focal',
  label: 'Focal length',
  unit: 'mm',
  initial: 100,
  min: 10,
  max: 500,
  step: 5,
};

const SWITCH: ParameterSpec = {
  key: 'flipped',
  label: 'Flipped',
  initial: 0,
  min: 0,
  max: 1,
  step: 1,
  toggle: true,
};

const GLASS: ParameterSpec<'school' | 'university'> = {
  key: 'glass',
  label: 'Glass',
  initial: 1,
  min: 1,
  max: 4,
  step: 1,
  choices: [
    { value: 1, label: 'BK7', group: 'Crown' },
    { value: 2, label: 'K5', group: 'Crown' },
    { value: 3, label: 'SF11', group: 'Flint', audience: 'university' },
    { value: 4, label: 'Custom' },
  ],
};

const SALT: ParameterSpec = {
  key: 'salt',
  label: 'Salt',
  initial: 1,
  min: 1,
  max: 2,
  step: 1,
  choices: [
    { value: 1, label: 'copper(II) sulfate', formula: 'CuSO4', help: 'Blue.' },
    { value: 2, label: 'water' },
  ],
};

function school(audience: string | undefined): boolean {
  return audience !== 'university';
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', NoResizeObserver);
  mountRoot();
});

afterEach(() => {
  unmountRoot();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function field(props: Partial<ParameterFieldProps> & { value: number }) {
  return (
    <ParameterField parameter={FOCAL} onChange={() => undefined} {...props} />
  );
}

function markup(node: ReactElement): string {
  return renderToStaticMarkup(node);
}

function mount(node: ReactElement): void {
  act(() => {
    root.render(node);
  });
}

function control(selector: string): HTMLElement {
  const found = host.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`nothing matches ${selector}`);
  return found;
}

function listOf(): HTMLSelectElement {
  const found = host.querySelector('select');
  if (!found) throw new Error('no list');
  return found;
}

function inputOf(selector: string): HTMLInputElement {
  const found = host.querySelector<HTMLInputElement>(selector);
  if (!found) throw new Error(`nothing matches ${selector}`);
  return found;
}

test('a number is a box after the name and the unit of its setting', () => {
  const html = markup(field({ value: 100 }));

  expect(html).toContain(
    '<label class="bench-field"><span class="bench-field__label">Focal length (mm)</span>',
  );
  expect(html).toContain('data-testid="value-focal"');
  expect(html).toContain('aria-label="Focal length"');
  expect(html).toContain('value="100"');
});

test('a setting that explains itself is followed by the question mark', () => {
  const plain = markup(field({ value: 100 }));
  const explained = markup(
    field({
      value: 100,
      parameter: { ...FOCAL, help: 'How far the lens focuses.' },
    }),
  );

  expect(plain).not.toContain('help-icon');
  expect(explained).toContain('help-icon');
});

test('a number the other settings of its piece bound stops there', () => {
  const edits: number[] = [];
  mount(
    field({
      value: 9,
      parameter: { ...FOCAL, maxOf: (values) => values.reach ?? 0 },
      values: { reach: 12 },
      onChange: (next) => {
        edits.push(next);
      },
    }),
  );
  act(() => {
    inputOf('[data-testid="value-focal"]').dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowUp',
        bubbles: true,
        cancelable: true,
      }),
    );
  });

  expect(edits).toStrictEqual([12]);
});

test('a number stops at its own largest value when nothing else bounds it', () => {
  const edits: number[] = [];
  mount(
    field({
      value: 498,
      onChange: (next) => {
        edits.push(next);
      },
    }),
  );
  act(() => {
    inputOf('[data-testid="value-focal"]').dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowUp',
        bubbles: true,
        cancelable: true,
      }),
    );
  });

  expect(edits).toStrictEqual([500]);
});

test('a number on its way to another stays typed, and is brought within bounds when the box is left', () => {
  const edits: number[] = [];
  mount(
    field({
      value: 100,
      onChange: (next) => {
        edits.push(next);
      },
    }),
  );
  const box = inputOf('[data-testid="value-focal"]');
  typeInto(box, '5');
  typeInto(box, '50');
  typeInto(box, '900');

  expect(edits).toStrictEqual([50]);

  act(() => {
    box.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  });

  expect(edits).toStrictEqual([50, 500]);
});

test('a switch is on when its value is not zero, with its test id on the box', () => {
  const html = markup(field({ parameter: SWITCH, value: 1 }));

  expect(html).toContain('<div class="bench-field bench-field--switch">');
  expect(html).toContain('bench-field__switch');
  expect(html).toContain('data-testid="value-flipped"');
  expect(html).toContain('checked=""');
  expect(markup(field({ parameter: SWITCH, value: 0 }))).not.toContain(
    'checked=""',
  );
});

test('a switch says 1 when it is turned on and 0 when it is turned off', () => {
  const edits: number[] = [];
  mount(
    field({
      parameter: SWITCH,
      value: 0,
      onChange: (next) => {
        edits.push(next);
      },
    }),
  );
  act(() => {
    inputOf('input[type="checkbox"]').click();
  });

  expect(edits).toStrictEqual([1]);
});

test('a switch with help carries its question mark beside it', () => {
  const html = markup(
    field({ parameter: { ...SWITCH, help: 'Mirror the piece.' }, value: 0 }),
  );

  expect(html).toContain('help-icon');
});

test('a list names its choices, runs of one group under their heading', () => {
  const html = markup(field({ parameter: GLASS, value: 2 }));

  expect(html).toContain('data-testid="value-glass"');
  expect(html).toContain(
    '<optgroup label="Crown"><option value="1">BK7</option><option value="2" selected="">K5</option></optgroup>',
  );
  expect(html).toContain(
    '<optgroup label="Flint"><option value="3">SF11</option></optgroup>',
  );
  expect(html).toContain('<option value="4">Custom</option>');
});

test('a list offers only the choices it is told to, and keeps the one picked', () => {
  const picked = markup(
    <ParameterField
      parameter={GLASS}
      value={3}
      offers={school}
      onChange={() => undefined}
    />,
  );
  const other = markup(
    <ParameterField
      parameter={GLASS}
      value={1}
      offers={school}
      onChange={() => undefined}
    />,
  );

  expect(picked).toContain('SF11');
  expect(other).not.toContain('SF11');
  expect(other).toContain('K5');
});

test('picking a choice hands up its value as a number', () => {
  const edits: number[] = [];
  mount(
    field({
      parameter: GLASS,
      value: 1,
      onChange: (next) => {
        edits.push(next);
      },
    }),
  );
  const select = listOf();
  act(() => {
    select.value = '2';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });

  expect(edits).toStrictEqual([2]);
});

test('an annotated list draws the formula of the choice picked and its note', () => {
  const html = markup(field({ parameter: SALT, value: 1, annotated: true }));

  expect(html).toContain('<div class="bench-field bench-field--choice">');
  expect(html).toContain('<label class="bench-field__row">');
  expect(html).toContain('<span class="bench-field__select">');
  expect(html).toContain(
    '<span class="bench-field__formula" data-testid="formula">',
  );
  expect(html).toContain('<sub>4</sub>');
  expect(html).toContain('<p class="bench-field__note">Blue.</p>');
});

test('an annotated list says nothing more of a choice with no formula and no note', () => {
  const html = markup(field({ parameter: SALT, value: 2, annotated: true }));

  expect(html).not.toContain('bench-field__formula');
  expect(html).not.toContain('bench-field__note');
});

test('a list that is not annotated stays on one row, whatever its choices carry', () => {
  const html = markup(field({ parameter: SALT, value: 1 }));

  expect(html).toContain('<label class="bench-field">');
  expect(html).not.toContain('bench-field__row');
  expect(html).not.toContain('bench-field__note');
});

test('a setting that explains itself opens a card under its own title', () => {
  vi.useFakeTimers();
  mount(
    field({
      parameter: {
        ...FOCAL,
        help: 'How far the lens focuses.',
        helpTitle: 'Reach',
      },
      value: 100,
    }),
  );
  cross(control('.help-icon'), { moved: true });

  expect(cardsAfterTheDelay()).toStrictEqual([
    'ReachHow far the lens focuses.',
  ]);
});
