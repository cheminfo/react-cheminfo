// @vitest-environment jsdom
/**
 * The card of the slot under the pointer: the family's readout card, saying
 * what the host makes of the tracking event — the slot, each series' value —
 * and gone when the pointer leaves. Three slots of 146 pixels from x 10, the
 * plot from y 10 to 228, as in the crosshair's tests.
 */

import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { TrackedLineChart } from '../TrackedLineChart.tsx';
import type { ChartSeries } from '../chartSeries.ts';

const SERIES: ChartSeries[] = [
  { id: 'a', label: '#1', values: [1, 2, 3], color: '#e69f00' },
  { id: 'b', label: '#2', values: [3, 2, 1], color: '#56b4e9' },
];

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() =>
    root.render(
      <TrackedLineChart
        categories={['1', '2', '3']}
        series={SERIES}
        width={460}
        height={260}
        y={{ showTicks: false }}
        readout={(event) => ({
          title: `Frame ${event.label}`,
          rows: event.values.map((item) => ({
            label: item.label,
            value: String(item.value),
            color: item.color,
          })),
        })}
      />,
    ),
  );
  target().getBoundingClientRect = () =>
    ({ left: 10, top: 10, width: 438, height: 218 }) as DOMRect;
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

function target(): SVGRectElement {
  return host.querySelector('rect[role="button"]') as SVGRectElement;
}

function send(type: string, x = 0, y = 0): void {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    relatedTarget: null,
  });
  act(() => {
    target().dispatchEvent(event);
  });
}

function card(): string | null {
  return (
    host.querySelector('[data-testid="line-chart-card"]')?.textContent ?? null
  );
}

test('the slot under the pointer has its card, each series’ value in it, and none once the pointer leaves', () => {
  const before = card();
  send('pointermove', 375, 100);
  const over = card();
  send('pointerout');

  expect([before, over, card()]).toStrictEqual([null, 'Frame 3#13#21', null]);
});
