// @vitest-environment jsdom
/**
 * Tab goes from one box to the next: the steppers are reached by the pointer,
 * and the arrows in the box step the same way, so they are no tab stop. With
 * the family's focus ring removed, a stop on a stepper is invisible and reads
 * as a Tab doing nothing.
 */

import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { NumberInput } from '../NumberInput.tsx';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function tabStops(): string[] {
  const stops: string[] = [];
  for (const element of host.querySelectorAll<HTMLElement>(
    'input, button, select, textarea, [tabindex]',
  )) {
    if (element.tabIndex >= 0 && !element.matches(':disabled')) {
      stops.push(element.getAttribute('aria-label') ?? element.tagName);
    }
  }
  return stops;
}

test('only the boxes are tab stops, not their steppers', () => {
  act(() =>
    root.render(
      <>
        <NumberInput ariaLabel="From" value={0} onChange={vi.fn()} />
        <NumberInput ariaLabel="To" value={10} onChange={vi.fn()} />
      </>,
    ),
  );

  expect(host.querySelectorAll('button')).toHaveLength(4);
  expect(tabStops()).toStrictEqual(['From', 'To']);
});

test('a stepper still steps on a click', () => {
  const written = vi.fn<(value: number) => void>();
  act(() =>
    root.render(<NumberInput ariaLabel="Ticks" value={5} onChange={written} />),
  );
  const [up] = host.querySelectorAll('button');

  act(() => up?.click());

  expect(written).toHaveBeenCalledExactlyOnceWith(6);
});
