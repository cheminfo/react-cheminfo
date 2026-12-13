/**
 * A press on a chart, and what letting go of it answers.
 *
 * `useChartZoom` holds the React state — the window on screen, and the drag
 * being made across it — and this holds the arithmetic that turns a release into
 * an answer: a window to show, a range to report, a click to report, or nothing
 * at all. Keeping the two apart is what lets the answer be tested without a
 * renderer, which is how `zoomedDomain` beside it has always been read, and it
 * is why this sits next to that file rather than inside the hook.
 *
 * Which of the four answers a release comes to is decided here for the same
 * reason. Only one of them moves the window; the other three leave the chart
 * exactly where it was, and deciding between them in one place is what stops a
 * gesture reporting a range and a click for the same drag. What a host can be
 * told is `chartGestureReports.ts`.
 */

import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';

import { isEditingField } from '../../panel/core/keyTargets.ts';
import type { ChartDomain, ZoomRules } from '../core/chartDomain.ts';
import type { PlotRect } from '../core/chartGeometry.ts';
import type { ChartScale } from '../core/chartScale.ts';
import { chartValue } from '../core/chartScale.ts';
import type { DragBox } from '../core/dragGeometry.ts';
import { wentNowhere } from '../core/dragGeometry.ts';
import type { ChartPoint } from '../core/svgPoint.ts';
import { svgPointAt } from '../core/svgPoint.ts';
import { zoomedDomain } from '../core/zoomDomain.ts';

import type {
  ChartClickModifiers,
  ChartGestureReports,
} from './chartGestureReports.ts';
import { isInsidePlot } from './useChartPointer.ts';

/** One gesture on the SVG, as React hands it over. */
type PointerHandler = (event: ReactPointerEvent<SVGSVGElement>) => void;
type KeyboardHandler = (event: ReactKeyboardEvent<SVGSVGElement>) => void;

/** No key held, which is what a plain click reports. */
const NO_MODIFIERS: ChartClickModifiers = { shift: false, alt: false };

/** What to spread onto the SVG for it to be zoomed. */
export interface ChartZoomHandlers {
  onPointerDown: PointerHandler;
  onPointerMove: PointerHandler;
  onPointerUp: PointerHandler;
  onPointerCancel: PointerHandler;
  onDoubleClick: () => void;
  onKeyDown: KeyboardHandler;
  /**
   * So the chart can hold the caret, which is what lets a key reach it.
   *
   * In the tab order rather than merely focusable by a click, because the chart
   * is* the widget here: a reader who navigates by keyboard has no other way to
   * reach it, and a chart nobody can focus answers no key at all. A viewer that
   * answers none takes itself back out of the order.
   */
  tabIndex: number;
}

/** The key that fits the window to everything drawn, on every chart. */
export const FIT_KEY = 'f';

/**
 * Whether a key press asks for the window to be fitted.
 *
 * A key pressed with a modifier belongs to the browser or to the page — Ctrl+F
 * is a search, and a chart that swallowed it to fit itself would be a chart
 * people stop typing near — and a key delivered to a field is part of what is
 * being written. Compared case-insensitively, so a capital arriving from a held
 * shift still fits.
 * @param event - The key press, as React delivers it or as the DOM does.
 * @returns Whether the chart should fit its window.
 */
export function asksToFit(
  event: Pick<
    KeyboardEvent,
    'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'target'
  >,
): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  if (isEditingField(event.target)) return false;
  return event.key.toLowerCase() === FIT_KEY;
}

/** A drag as it is held, tied to the pointer that started it. */
export interface Drag extends DragBox {
  /** So a second finger cannot take a drag over from the first. */
  pointerId: number;
}

/**
 * What letting go of a drag comes to, told to the host on the way.
 *
 * One reading of the gesture answers all four outcomes, so what a select drag
 * reports and what a zoom would have shown can never drift apart: the clamping
 * to the plot, the `minimumDrag` test and the sorting after inverting are done
 * once, in `zoomedDomain`. A click is told to `reports.onClick` as soon as it is
 * read; holding it back until it cannot be half of a double click is the
 * caller's business.
 * @param current - The window in force, kept on the axis that is not asked for.
 * @param released - The two corners as the button came up, in user units.
 * @param plot - Where the plot sits inside the SVG.
 * @param xScale - The x axis as the chart is currently zoomed.
 * @param yScale - The y axis, likewise.
 * @param rules - How the y axis behaves and what a drag means.
 * @param reports - What the host asked to be told.
 * @param modifiers - Which keys were held as the button came up.
 * @returns The window to show, `null` when the chart stays where it is.
 */
export function answeredRelease(
  current: ChartDomain,
  released: DragBox,
  plot: PlotRect,
  xScale: ChartScale,
  yScale: ChartScale,
  rules: ZoomRules,
  reports: ChartGestureReports,
  modifiers: ChartClickModifiers = NO_MODIFIERS,
): ChartDomain | null {
  const mode = rules.drag ?? 'xAxis';
  const next = zoomedDomain(current, released, plot, xScale, yScale, rules);
  if (next === null) {
    if (mode !== 'select') {
      reportClick(released, plot, xScale, yScale, reports.onClick, modifiers);
    }
    return null;
  }
  if (mode === 'select') {
    reports.onSelectRange?.(next.x);
    return null;
  }
  return next;
}

/**
 * The drag a press begins, `null` for a press that begins none.
 *
 * The host is asked before the pointer is captured rather than after it: a press
 * taken from whatever it landed on cannot be handed back mid-gesture, so an
 * integration boundary or a cursor drawn on the chart would never see the moves
 * that drag it.
 * @param event - The press.
 * @param svg - The SVG it was made on, which is what places it in user units.
 * @param shouldStartDrag - Whether the host lets the chart have it, absent when
 * every press over the SVG is the chart's.
 * @returns The drag, `null` when the press was not the chart's to take or the
 * SVG cannot place the pointer.
 */
export function startedDrag(
  event: ReactPointerEvent<SVGSVGElement>,
  svg: SVGSVGElement | null,
  shouldStartDrag: ((point: ChartPoint) => boolean) | undefined,
): Drag | null {
  if (event.button !== LEFT_BUTTON) return null;
  const point = svgPointAt(svg, event.clientX, event.clientY);
  if (point === null) return null;
  if (shouldStartDrag !== undefined && !shouldStartDrag(point)) return null;
  // Captured so a drag running off the plot — which is how the y axis is asked
  // for — keeps being reported.
  event.currentTarget.setPointerCapture(event.pointerId);
  return {
    pointerId: event.pointerId,
    // A finger may roll further than a mouse before its press is a drag.
    pointerType: event.pointerType,
    fromX: point.x,
    fromY: point.y,
    toX: point.x,
    toY: point.y,
  };
}

/**
 * Where a drag has got to, when the event belongs to it.
 * @param drag - The drag being made, `null` when none is.
 * @param event - The pointer event just received.
 * @param svg - The SVG the gesture is made on.
 * @returns The drag with its far corner moved, `null` when the event is not
 * part of it or the SVG cannot place the pointer.
 */
export function draggedTo(
  drag: Drag | null,
  event: ReactPointerEvent<SVGSVGElement>,
  svg: SVGSVGElement | null,
): Drag | null {
  if (drag?.pointerId !== event.pointerId) return null;
  const point = svgPointAt(svg, event.clientX, event.clientY);
  if (point === null) return null;
  return { ...drag, toX: point.x, toY: point.y };
}

/**
 * Give the pointer back, so the next gesture reaches whatever it is aimed at.
 * @param event - The event ending the drag.
 */
export function releaseDrag(event: ReactPointerEvent<SVGSVGElement>): void {
  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
    event.currentTarget.releasePointerCapture(event.pointerId);
  }
}

/**
 * Tell a host where a press that went nowhere landed, in the units the chart is
 * measured in.
 *
 * The travel is measured by `wentNowhere`, as the hand made it and before any
 * clamping to the plot: a gesture that ran out over the tick labels travelled
 * however far it travelled, and one begun outside the plot is refused by
 * `isInsidePlot` rather than by arithmetic that pretends it stopped at the edge.
 * @param released - The gesture as it was let go, in user units of the SVG.
 * @param plot - Where the plot sits inside that SVG, which a click has to be
 * over for the values it inverts to be ones the chart is drawing.
 * @param xScale - The horizontal axis as the chart is currently zoomed.
 * @param yScale - The vertical axis, likewise.
 * @param onClick - What the host asked to be told, absent when it asked for
 * nothing.
 * @param modifiers - Which keys were held as the button came up.
 */
function reportClick(
  released: DragBox,
  plot: PlotRect,
  xScale: ChartScale,
  yScale: ChartScale,
  onClick:
    ((point: ChartPoint, modifiers: ChartClickModifiers) => void) | undefined,
  modifiers: ChartClickModifiers,
): void {
  if (onClick === undefined || !wentNowhere(released)) return;
  // Where the button came up rather than where it went down: the two are within
  // `minimumDrag` of each other, and the release is where the user was looking.
  const point = { x: released.toX, y: released.toY };
  if (!isInsidePlot(plot, point)) return;
  onClick(
    { x: chartValue(xScale, point.x), y: chartValue(yScale, point.y) },
    modifiers,
  );
}

/** Which button drags a box; the others belong to menus and to panning. */
const LEFT_BUTTON = 0;
