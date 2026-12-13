/**
 * The press made on a chart: the drag under the hand, the click held until it
 * cannot be half of a double click, and the double click that fits the window.
 *
 * `useChartZoom` holds the window and hands it over; this holds what the hand
 * is doing to it. A double click is heard twice — read off the releases, which
 * is the only way a tablet says it, and from the browser's `dblclick`, which a
 * desktop sends a moment after — and fitting the window twice changes nothing.
 */

import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { ChartDomain, ZoomRules } from '../core/chartDomain.ts';
import type { PlotRect } from '../core/chartGeometry.ts';
import type { ChartScale } from '../core/chartScale.ts';
import type { ZoomSelection } from '../core/zoomDomain.ts';
import { zoomSelection } from '../core/zoomDomain.ts';

import type { ChartGestureReports } from './chartGestureReports.ts';
import type { ChartZoomHandlers, Drag } from './chartGestures.ts';
import {
  answeredRelease,
  draggedTo,
  releaseDrag,
  startedDrag,
} from './chartGestures.ts';
import { createClickHold } from './clickHold.ts';

/** The chart a press is made on, and what the press can do to it. */
export interface ChartDragOptions extends ChartGestureReports {
  /** The SVG the gestures are made on, as it was handed to its `ref`. */
  svgRef: RefObject<SVGSVGElement | null>;
  /** The window on screen, kept on the axis a drag does not ask for. */
  domain: ChartDomain;
  /** Where the plot sits inside the SVG. */
  plot: PlotRect;
  /** The horizontal axis as the chart is currently zoomed. */
  xScale: ChartScale;
  /** The vertical axis, likewise. */
  yScale: ChartScale;
  /** How the y axis behaves and what a drag means. */
  rules: ZoomRules;
  /** Show the window a drag asked for. */
  show: (domain: ChartDomain) => void;
  /** Fit the window to everything drawn. */
  reset: () => void;
}

/** The drag being made, and the handlers that make it. */
export interface ChartDrag {
  /** The drag being made, `null` when none is. */
  selection: ZoomSelection | null;
  /** Put on the SVG, beside the handlers of the keys. */
  handlers: Omit<ChartZoomHandlers, 'onKeyDown' | 'tabIndex'>;
  /**
   * Report the click being held now, so a host hears of it before whatever
   * the chart is about to do next.
   */
  flushClick: () => void;
}

/**
 * Follow a press across a chart, and answer it when it is let go.
 * @param options - The chart, its window and what to report.
 * @returns The drag being made and the handlers that make it.
 */
export function useChartDrag(options: ChartDragOptions): ChartDrag {
  const {
    svgRef,
    domain,
    plot,
    xScale,
    yScale,
    rules,
    show,
    reset,
    onSelectRange,
    onClick,
    shouldStartDrag,
  } = options;

  const [drag, setDrag] = useState<Drag | null>(null);
  const [clicks] = useState(createClickHold);
  // A click still held when the chart goes is told to nobody.
  useEffect(() => clicks.cancel, [clicks]);

  // A held click is told to the host as it is when the wait runs out: by then
  // the host has re-rendered for the click before, and its handler with it.
  const latestClick = useRef(onClick);
  useLayoutEffect(() => {
    latestClick.current = onClick;
  });
  const heldClick = useMemo<ChartGestureReports['onClick']>(
    () =>
      onClick === undefined
        ? undefined
        : (point, modifiers) => {
            clicks.hold(() => latestClick.current?.(point, modifiers));
          },
    [clicks, onClick],
  );

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      const started = startedDrag(event, svgRef.current, shouldStartDrag);
      if (started !== null) setDrag(started);
    },
    [svgRef, shouldStartDrag],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      const moved = draggedTo(drag, event, svgRef.current);
      if (moved !== null) setDrag(moved);
    },
    [drag, svgRef],
  );

  const onPointerUp = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      if (drag?.pointerId !== event.pointerId) return;
      releaseDrag(event);
      setDrag(null);
      const released = draggedTo(drag, event, svgRef.current) ?? drag;
      if (clicks.released(released)) {
        reset();
        return;
      }
      const next = answeredRelease(
        domain,
        released,
        plot,
        xScale,
        yScale,
        rules,
        { onSelectRange, onClick: heldClick },
        // Read off the release rather than off the press, because that is where
        // the reader was looking and what `reportClick` already inverts.
        { shift: event.shiftKey, alt: event.altKey },
      );
      if (next !== null) show(next);
    },
    [
      drag,
      clicks,
      domain,
      plot,
      xScale,
      yScale,
      svgRef,
      rules,
      onSelectRange,
      heldClick,
      show,
      reset,
    ],
  );

  const onPointerCancel = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      if (drag?.pointerId !== event.pointerId) return;
      releaseDrag(event);
      setDrag(null);
    },
    [drag],
  );

  const onDoubleClick = useCallback(() => {
    clicks.cancel();
    reset();
  }, [clicks, reset]);

  const selection = useMemo(
    () => zoomSelection(drag, yScale, rules),
    [drag, yScale, rules],
  );

  return {
    selection,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onDoubleClick,
    },
    flushClick: clicks.flush,
  };
}
