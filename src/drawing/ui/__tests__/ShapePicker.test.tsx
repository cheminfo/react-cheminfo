// @vitest-environment jsdom
/**
 * The shape menu: its sections, its search, what a click on a tile asks for,
 * and the keys that move between its tiles.
 */

import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { typeInto } from '../../../__tests__/dom.ts';
import type { ShapePickerId } from '../../core/shapeCatalog.ts';
import type { ShapePickerProps } from '../ShapePicker.tsx';
import { ShapePicker } from '../ShapePicker.tsx';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  host.remove();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function render(
  props: Partial<ShapePickerProps> = {},
): Array<[ShapePickerId, 'take' | 'add']> {
  const picks: Array<[ShapePickerId, 'take' | 'add']> = [];
  act(() => {
    root.render(
      <ShapePicker
        onPick={(id, how) => {
          picks.push([id, how]);
        }}
        {...props}
      />,
    );
  });
  return picks;
}

// Each section on show: its heading, and the names of its tiles.
function sections(): Array<[string, string[]]> {
  const result: Array<[string, string[]]> = [];
  for (const group of host.querySelectorAll('[role="group"]')) {
    const names: string[] = [];
    for (const tile of group.querySelectorAll('button[data-shape]')) {
      names.push(tile.getAttribute('aria-label') ?? '');
    }
    const heading = document.querySelector(
      `#${CSS.escape(group.getAttribute('aria-labelledby') ?? '')}`,
    );
    result.push([heading?.textContent ?? '', names]);
  }
  return result;
}

function tile(id: ShapePickerId): HTMLButtonElement {
  const found = host.querySelector<HTMLButtonElement>(
    `[data-shape="${CSS.escape(id)}"]`,
  );
  if (!found) throw new Error(`No tile ${id}`);
  return found;
}

function searchBox(): HTMLInputElement {
  const found = host.querySelector('input');
  if (!found) throw new Error('No search box');
  return found;
}

function press(element: Element, key: string): void {
  act(() => {
    element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  });
}

function click(element: Element, detail: number): void {
  act(() => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail }));
  });
}

function hover(id: ShapePickerId): void {
  act(() => {
    tile(id).dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  });
}

// The leaf texts of the open tooltip: its title, then its keys.
function tooltipTexts(): string[] {
  const texts: string[] = [];
  for (const span of document.body.querySelectorAll('.bp6-tooltip span')) {
    if (span.children.length === 0) texts.push(span.textContent);
  }
  return texts;
}

test('the menu holds 26 tiles in four sections, each named by its heading', () => {
  render();

  expect(sections()).toStrictEqual([
    ['Lines', ['Line', 'Polyline', 'Curve', 'Polygon']],
    [
      'Basic',
      [
        'Rectangle',
        'Rounded rectangle',
        'Ellipse',
        'Circle',
        'Triangle',
        'Right triangle',
        'Diamond',
        'Parallelogram',
        'Trapezoid',
        'Regular polygon',
        'Star',
        'Plus',
        'Donut',
        'Cylinder',
        'Cube',
      ],
    ],
    [
      'Arrows',
      ['Block arrow', 'Double block arrow', 'Chevron', 'Pentagon arrow'],
    ],
    ['Callouts', ['Rectangle callout', 'Rounded callout', 'Oval callout']],
  ]);
  expect(document.activeElement).toBe(searchBox());
});

test('a search keeps the tiles that match, and says so when none does', () => {
  render();

  typeInto(searchBox(), 'star');

  expect(sections()).toStrictEqual([['Basic', ['Star']]]);

  typeInto(searchBox(), 'arrow');

  expect(sections()).toStrictEqual([
    [
      'Arrows',
      ['Block arrow', 'Double block arrow', 'Chevron', 'Pentagon arrow'],
    ],
  ]);

  typeInto(searchBox(), 'zzz');

  expect(sections()).toStrictEqual([]);
  expect(host.querySelector('.shape-picker__empty')?.textContent).toBe(
    'No shape matches “zzz”.',
  );
});

test('a click takes a tile in hand, a double click or a key adds one, Enter adds the first match', () => {
  const picks = render({ current: 'star', omit: ['curve'] });

  click(tile('triangle'), 1);
  click(tile('triangle'), 2);
  // Enter or Space on a focused button is a click with no count.
  click(tile('cube'), 0);
  typeInto(searchBox(), 'cyl');
  press(searchBox(), 'Enter');

  expect(picks).toStrictEqual([
    ['triangle', 'take'],
    ['triangle', 'add'],
    ['cube', 'add'],
    ['cylinder', 'add'],
  ]);

  typeInto(searchBox(), '');
  const pressed: Array<string | undefined> = [];
  for (const element of host.querySelectorAll<HTMLElement>(
    '[aria-pressed="true"]',
  )) {
    pressed.push(element.dataset.shape);
  }

  expect(pressed).toStrictEqual(['star']);
  expect(host.querySelector('[data-shape="curve"]')).toBeNull();
});

test('Enter and the down arrow in the search do nothing when no tile matches', () => {
  const picks = render();

  typeInto(searchBox(), 'zzz');
  press(searchBox(), 'Enter');
  press(searchBox(), 'ArrowDown');

  expect(picks).toStrictEqual([]);
  expect(document.activeElement).toBe(searchBox());
});

test('a tooltip names the tile under the pointer, and the key the site gives it', () => {
  vi.useFakeTimers();
  render({ keys: { star: 's' } });

  hover('star');

  expect(tooltipTexts()).toStrictEqual([]);

  act(() => {
    vi.advanceTimersByTime(300);
  });

  expect(tooltipTexts()).toStrictEqual(['Star', 's']);

  // Once open, the tooltip follows the pointer to the next tile at once.
  hover('ellipse');

  expect(tooltipTexts()).toStrictEqual(['Ellipse']);
});

test('a search that hides the tile under the pointer closes its tooltip, and no other', () => {
  vi.useFakeTimers();
  render();
  hover('star');
  act(() => {
    vi.advanceTimersByTime(300);
  });

  expect(tooltipTexts()).toStrictEqual(['Star']);

  typeInto(searchBox(), 'arrow');
  act(() => {
    vi.advanceTimersByTime(500);
  });

  expect(tooltipTexts()).toStrictEqual([]);

  hover('chevron');
  act(() => {
    vi.advanceTimersByTime(300);
  });
  typeInto(searchBox(), 'chev');
  act(() => {
    vi.advanceTimersByTime(500);
  });

  expect(tooltipTexts()).toStrictEqual(['Chevron']);
});

test('a tile is draggable only when the site makes it so', () => {
  render({
    dragProps: (id) =>
      id === 'polyline'
        ? undefined
        : { draggable: true, onDragStart: () => undefined },
  });

  expect(tile('polyline').getAttribute('draggable')).toBeNull();
  expect(tile('star').getAttribute('draggable')).toBe('true');
});

test('the arrows move between the tiles on show, and up from the first row returns to the search', () => {
  render();

  press(searchBox(), 'ArrowDown');

  expect(document.activeElement).toBe(tile('line'));

  press(tile('line'), 'ArrowDown');

  expect(document.activeElement).toBe(tile('rectangle'));

  press(tile('rectangle'), 'End');

  expect(document.activeElement).toBe(tile('oval-callout'));

  press(tile('oval-callout'), 'Home');
  press(tile('line'), 'ArrowLeft');

  expect(document.activeElement).toBe(tile('line'));

  press(tile('line'), 'ArrowUp');

  expect(document.activeElement).toBe(searchBox());

  typeInto(searchBox(), 'arrow');
  press(searchBox(), 'ArrowDown');
  press(tile('block-arrow'), 'ArrowRight');

  expect(document.activeElement).toBe(tile('double-arrow'));
});
