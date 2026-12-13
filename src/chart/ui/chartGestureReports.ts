/**
 * What a host can be told about a gesture on a chart, beyond the window it is
 * shown anyway: the range a select drag swept out, and where a click landed.
 *
 * `chartGestures.ts` decides which of them a release answers, and
 * `useChartZoom` holds a click back long enough to tell it from the first half
 * of a double click.
 */

import type { ChartPoint } from '../core/svgPoint.ts';

/**
 * Which keys were held as a click was let go.
 *
 * Reported rather than interpreted, because what a modifier *means* is a
 * question about the measurement and not about the gesture layer: on a mass
 * spectrum a held shift asks for the peak to be watched for, and on an infrared
 * one it will mean something else entirely. The chart says which keys were
 * down; whoever knows what is being measured decides what that asks for.
 */
export interface ChartClickModifiers {
  /** Whether shift was held. */
  shift: boolean;
  /** Whether alt — option on a Mac — was held. */
  alt: boolean;
}

/** What a host asks to be told, beyond the window it is shown anyway. */
export interface ChartGestureReports {
  /**
   * What to do with the two values a `select` drag swept out, in the units of
   * the horizontal axis and stated low end first.
   *
   * The window is left exactly where it was: the gesture asked where a peak
   * begins and ends, not to look closer at it, and a chart that zoomed to the
   * boundaries as they were set would take the neighbouring peaks off the screen
   * every time. The ends are sorted before anyone is told, because a drag made
   * right to left is as ordinary as one made left to right and an axis drawn
   * right to left inverts them again — a range of `[2.9, 2.4]` minutes
   * integrates nothing.
   * @default nothing is reported, and a select drag then does nothing at all
   */
  onSelectRange?: (range: [number, number]) => void;
  /**
   * What to do with a press that went nowhere, in the units the chart is
   * measured in — an m/z, a wavenumber, a retention time and a value.
   *
   * Nowhere means nowhere on **either** axis: a press is a click when it
   * travelled less than `minimumDrag` across and less than that down — four
   * units for a mouse, twelve for a finger or a pen, whose tap rolls as it
   * lifts. Only the horizontal travel decides whether there is a window to zoom
   * to, so a drag of one pixel across and three hundred down asks for no window
   * — but it is plainly a gesture that was made, and calling it a press that
   * went nowhere would put a scan on the chart nobody pointed at.
   *
   * **A click is reported `DOUBLE_CLICK_DELAY` after it is let go**, never at
   * once: a second click landing near it in that time makes the two a double
   * click, which fits the window and is reported as neither. Anything else the
   * chart is asked to do in the meantime — another click further off, a drag,
   * the fit key — reports the held click first, so the host hears of gestures
   * in the order they were made. The point and the modifiers are the ones of
   * the release.
   *
   * A `select` drag is never reported here at all. Its answer is a range or it
   * is nothing, and a near-vertical integration drag that moved the cursor
   * instead would be answering a question the chemist did not ask.
   *
   * There is no other way to be told about a click: hovering is a different
   * question, answered continuously and by every tremor of a hand resting on the
   * chart, and choosing the scan at 2.500 minutes is a decision made by pressing.
   * Only a press let go over the plot is reported — the gestures are heard on the
   * whole SVG, so the axis titles and the tick labels are under them too, and a
   * click on the word `m/z` inverted through the scales lands at a value the
   * chart is not even drawing.
   * @default nothing is reported
   */
  onClick?: (point: ChartPoint, modifiers: ChartClickModifiers) => void;
  /**
   * Whether a press at this point of the SVG, in its own user units, begins a
   * drag at all.
   *
   * In pixels rather than in data units because that is the question being
   * asked: whatever else is drawn on the chart — an integration boundary to be
   * taken hold of, a cursor to be slid — was placed in pixels, and `isInsidePlot`
   * is here for exactly this. Refusing means the press is never captured, so it
   * reaches whatever is under it and that thing keeps the rest of the gesture;
   * captured first and refused afterwards, the handle would never see the move
   * events that drag it.
   * @default every press over the SVG begins a drag
   */
  shouldStartDrag?: (point: ChartPoint) => boolean;
}
