import { expect, test } from 'vitest';

import type { ChartDomain } from '../chartDomain.ts';
import type { PlotRect } from '../chartGeometry.ts';
import { chartScale } from '../chartScale.ts';
import {
  MINIMUM_DRAG,
  MINIMUM_TOUCH_DRAG,
  minimumDrag,
  wentNowhere,
} from '../dragGeometry.ts';
import { selectionRectangle } from '../selectionGeometry.ts';
import { zoomSelection, zoomedDomain } from '../zoomDomain.ts';

/** A plot at the corner of the SVG, one pixel to one data unit. */
const plot: PlotRect = {
  left: 0,
  top: 0,
  width: 400,
  height: 200,
  right: 400,
  bottom: 200,
};

const shown: ChartDomain = { x: [100, 500], y: [0, 100] };
const xScale = chartScale(shown.x[0], shown.x[1], plot.left, plot.right);
const yScale = chartScale(shown.y[0], shown.y[1], plot.bottom, plot.top);

/** Eight units across, which a fingertip rolls as it lifts. */
const rolled = { fromX: 100, fromY: 50, toX: 108, toY: 50 };

test('a finger or a pen may travel three times as far as a mouse', () => {
  expect(MINIMUM_DRAG).toBe(4);
  expect(MINIMUM_TOUCH_DRAG).toBe(12);
  expect(minimumDrag()).toBe(4);
  expect(minimumDrag('mouse')).toBe(4);
  expect(minimumDrag('touch')).toBe(12);
  expect(minimumDrag('pen')).toBe(12);
});

test('a tap that rolled eight units went nowhere, a mouse that did went somewhere', () => {
  expect(wentNowhere({ ...rolled, pointerType: 'touch' })).toBe(true);
  expect(wentNowhere({ ...rolled, pointerType: 'pen' })).toBe(true);
  expect(wentNowhere({ ...rolled, pointerType: 'mouse' })).toBe(false);
  expect(wentNowhere(rolled)).toBe(false);
  // Twelve down is a gesture whatever made it.
  expect(
    wentNowhere({
      fromX: 100,
      fromY: 50,
      toX: 100,
      toY: 62,
      pointerType: 'touch',
    }),
  ).toBe(false);
});

test('a rolled tap asks for no window, and its preview draws nothing', () => {
  const tap = { ...rolled, pointerType: 'touch' };

  expect(zoomedDomain(shown, tap, plot, xScale, yScale)).toBeNull();
  expect(selectionRectangle(zoomSelection(tap, yScale), plot)).toBeNull();
});

test('the same eight units made with a mouse zoom, and are previewed', () => {
  expect(zoomedDomain(shown, rolled, plot, xScale, yScale)).toStrictEqual({
    x: [200, 208],
    y: [0, 100],
  });
  expect(selectionRectangle(zoomSelection(rolled, yScale), plot)).toStrictEqual(
    { x: 100, y: 0, width: 8, height: 200 },
  );
});

test('the preview keeps the pointer that made the drag', () => {
  expect(
    zoomSelection({ ...rolled, pointerType: 'touch' }, yScale),
  ).toStrictEqual({ ...rolled, pointerType: 'touch', zoomsYAxis: false });
});
