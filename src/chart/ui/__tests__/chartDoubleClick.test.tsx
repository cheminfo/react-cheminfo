// @vitest-environment jsdom
/**
 * A double click fits the window and is never two clicks, and a finger's tap is
 * a tap however far it rolled as it lifted.
 *
 * The plot is 520 user units wide from x 64 and 352 tall from y 10, so on a
 * window of 0 to 600 by 0 to 100 the point x 324, y 186 is 300 at 50, and x 454
 * is 450.
 */

import { act } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { ChartDomain } from '../../core/chartDomain.ts';
import type { ChartPoint } from '../../core/svgPoint.ts';
import type { ChartClickModifiers } from '../chartGestureReports.ts';
import { DOUBLE_CLICK_DELAY } from '../clickHold.ts';

import {
  installProbeStubs,
  mount,
  plot,
  resetProbes,
  waitOutDoubleClick,
  zoom,
} from './zoomProbe.tsx';

beforeEach(() => {
  installProbeStubs();
  vi.useFakeTimers();
});

afterEach(() => {
  resetProbes();
  vi.useRealTimers();
});

const fitted: ChartDomain = { x: [0, 600], y: [0, 100] };

/** A finger, as `PointerEvent.pointerType` names it. */
const FINGER = { pointerType: 'touch' };

/**
 * The browser's own double click, which a desktop sends after the second
 * release and a tablet does not send at all.
 * @param at - Where, in user units.
 */
function browserDoubleClick(at: ChartPoint): void {
  const svg = document.querySelector('svg') as SVGSVGElement;
  act(() => {
    svg.dispatchEvent(
      new MouseEvent('dblclick', {
        bubbles: true,
        clientX: at.x,
        clientY: at.y,
      }),
    );
  });
}

/**
 * Drag across the middle of the plot, so there is a window to fit back.
 * @param drag - The probe's drag.
 * @param how - What made it.
 * @param how.pointerType - As `PointerEvent.pointerType` names it.
 */
function zoomIn(
  drag: ReturnType<typeof mount>['drag'],
  how: { pointerType?: string } = {},
): void {
  drag({ x: plot.left + 100, y: 100 }, { x: plot.left + 300, y: 120 }, how);

  expect(zoom?.domain.x).not.toStrictEqual(fitted.x);
}

test('a click is reported once the double-click delay has run out, with the keys of its release', () => {
  const clicks: Array<{ point: ChartPoint; modifiers: ChartClickModifiers }> =
    [];
  const { drag } = mount({
    fitted,
    onClick: (point, modifiers) => clicks.push({ point, modifiers }),
  });

  drag({ x: 324, y: 186 }, { x: 324, y: 186 }, { shiftKey: true });
  act(() => {
    vi.advanceTimersByTime(DOUBLE_CLICK_DELAY - 1);
  });

  expect(clicks).toStrictEqual([]);

  act(() => {
    vi.advanceTimersByTime(1);
  });

  expect(clicks).toStrictEqual([
    { point: { x: 300, y: 50 }, modifiers: { shift: true, alt: false } },
  ]);
  expect(zoom?.domain).toBe(fitted);
});

test('a held click goes to the handler the host holds when it is reported', () => {
  const heard: string[] = [];
  const { drag, rerender } = mount({
    fitted,
    onClick: () => heard.push('before'),
  });

  drag({ x: 324, y: 186 }, { x: 324, y: 186 });
  rerender({ fitted, onClick: () => heard.push('after') });
  waitOutDoubleClick();

  expect(heard).toStrictEqual(['after']);
});

test('a double click fits the window and is never reported as a click', () => {
  const clicks: ChartPoint[] = [];
  const { drag } = mount({ fitted, onClick: (point) => clicks.push(point) });
  zoomIn(drag);

  drag({ x: 324, y: 186 }, { x: 324, y: 186 });
  drag({ x: 326, y: 187 }, { x: 326, y: 187 });

  // Fitted on the second release, before the browser says anything.
  expect(zoom?.domain).toStrictEqual(fitted);

  browserDoubleClick({ x: 326, y: 187 });
  waitOutDoubleClick();
  waitOutDoubleClick();

  expect(clicks).toStrictEqual([]);
  expect(zoom?.domain).toStrictEqual(fitted);
});

test('a double tap fits the window with no dblclick from the browser', () => {
  const clicks: ChartPoint[] = [];
  const { drag } = mount({ fitted, onClick: (point) => clicks.push(point) });
  zoomIn(drag, FINGER);

  // The first tap rolled as it lifted, and the second landed twenty units off.
  drag({ x: 324, y: 186 }, { x: 330, y: 190 }, FINGER);
  drag({ x: 350, y: 186 }, { x: 350, y: 186 }, FINGER);
  waitOutDoubleClick();

  expect(clicks).toStrictEqual([]);
  expect(zoom?.domain).toStrictEqual(fitted);
});

test('a chart that reports no click still fits on a double tap', () => {
  const { drag } = mount({ fitted });
  zoomIn(drag, FINGER);

  drag({ x: 324, y: 186 }, { x: 324, y: 186 }, FINGER);
  drag({ x: 324, y: 186 }, { x: 324, y: 186 }, FINGER);

  expect(zoom?.domain).toStrictEqual(fitted);
});

test('two clicks far apart are two clicks, reported in the order they were made', () => {
  const clicks: ChartPoint[] = [];
  const { drag } = mount({ fitted, onClick: (point) => clicks.push(point) });

  drag({ x: 324, y: 186 }, { x: 324, y: 186 });
  drag({ x: 454, y: 186 }, { x: 454, y: 186 });

  // The second click, landing far off, said the first was a single one.
  expect(clicks).toStrictEqual([{ x: 300, y: 50 }]);

  waitOutDoubleClick();

  expect(clicks).toStrictEqual([
    { x: 300, y: 50 },
    { x: 450, y: 50 },
  ]);
  expect(zoom?.domain).toBe(fitted);
});

test('a tap that rolled eight units as it lifted is a click, not a zoom', () => {
  const clicks: ChartPoint[] = [];
  const { drag } = mount({ fitted, onClick: (point) => clicks.push(point) });

  drag({ x: 316, y: 186 }, { x: 324, y: 186 }, FINGER);
  waitOutDoubleClick();

  expect(zoom?.domain).toBe(fitted);
  expect(clicks).toStrictEqual([{ x: 300, y: 50 }]);
});

test('a mouse press that travelled eight units is still a zoom', () => {
  const clicks: ChartPoint[] = [];
  const { drag } = mount({ fitted, onClick: (point) => clicks.push(point) });

  drag({ x: 316, y: 186 }, { x: 324, y: 186 });
  waitOutDoubleClick();

  const shown = zoom?.domain as ChartDomain;

  // x 316 is 252 units into the plot of 520.
  expect(shown.x[0]).toBeCloseTo((252 / 520) * 600, 9);
  expect(shown.x[1]).toBeCloseTo(300, 9);
  expect(shown.y).toStrictEqual(fitted.y);
  expect(clicks).toStrictEqual([]);
});

test('a click still held when the chart goes is told to nobody', () => {
  const clicks: ChartPoint[] = [];
  const { drag } = mount({ fitted, onClick: (point) => clicks.push(point) });

  drag({ x: 324, y: 186 }, { x: 324, y: 186 });
  resetProbes();
  waitOutDoubleClick();

  expect(clicks).toStrictEqual([]);
});
