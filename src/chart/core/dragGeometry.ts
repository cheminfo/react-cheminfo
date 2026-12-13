/**
 * Where a drag went, read off its two corners: how far it travelled, whether
 * that makes it a gesture at all, and what it passed on the way.
 *
 * Every question here is asked of the corners as the hand made them, before
 * anything is clamped to the plot, and nothing touches React or the DOM — so
 * the preview, the release and the click all read a drag the same way.
 */

import { DEFAULT_Y_AXIS_RULES } from './chartDomain.ts';
import type { ChartScale } from './chartScale.ts';
import { chartPixel } from './chartScale.ts';

/**
 * How far a mouse has to travel before a press counts as a gesture rather than
 * as a click, in user units of the SVG.
 *
 * Across the x axis it is what decides whether there is a window at all: below
 * this the gesture is a click that happened to wobble — which is most clicks
 * made on a trackpad — and zooming to it would leave a window a fraction of a
 * data unit wide, from which the only way back is the double click nobody knows
 * about yet. `wentNowhere` asks the same question of the vertical travel before
 * a release is called a click, since a drag of one pixel across and three
 * hundred down went somewhere. A finger or a pen is allowed
 * `MINIMUM_TOUCH_DRAG` instead, and `minimumDrag` says which applies.
 */
export const MINIMUM_DRAG = 4;

/**
 * How far a finger or a pen has to travel before a press counts as a gesture
 * rather than as a tap, in user units of the SVG.
 *
 * A finger rolls as it lifts, so a tap on a tablet routinely travels further
 * than `MINIMUM_DRAG`: read as a drag, it would zoom the chart onto a sliver a
 * few pixels wide, and the tap meant to place something would place nothing.
 * Three times the mouse's allowance keeps a tap a tap and still lets the
 * shortest deliberate drag through.
 */
export const MINIMUM_TOUCH_DRAG = 12;

/**
 * How far a `dual` drag has to travel vertically before it brings the y axis
 * with it, in user units of the SVG.
 *
 * Far enough above `MINIMUM_DRAG` that no drag meant to stay level reaches it by
 * the tremor of a hand or the slope of a trackpad swipe, and near enough that
 * the rectangle a reader wants costs one gesture rather than a reach for the
 * margin. The preview changes shape on the pixel it is crossed, so the number
 * itself never has to be learnt: the first drag that crosses it teaches the
 * gesture, and the first that recrosses it back shows the way out.
 */
export const DUAL_ZOOM_TRAVEL = 24;

/** The two corners of a drag, in the user units of the SVG. */
export interface DragBox {
  /** Where the press landed, horizontally. */
  fromX: number;
  /** Where it landed vertically. */
  fromY: number;
  /** Where the pointer is now, horizontally. */
  toX: number;
  /** Where it is vertically. */
  toY: number;
  /**
   * What made the press, as `PointerEvent.pointerType` names it: `mouse`,
   * `pen` or `touch`. It decides how far the press may travel and still be a
   * click, through `minimumDrag`.
   * @default undefined — read as a mouse
   */
  pointerType?: string;
}

/**
 * How far a press made with this pointer has to travel before it is a gesture.
 * @param pointerType - What made the press, as `PointerEvent.pointerType`
 * names it; absent for a mouse.
 * @returns `MINIMUM_TOUCH_DRAG` for a finger or a pen, `MINIMUM_DRAG` for
 * anything else.
 */
export function minimumDrag(pointerType?: string): number {
  return isTouchPointer(pointerType) ? MINIMUM_TOUCH_DRAG : MINIMUM_DRAG;
}

/**
 * Whether a press was made by a finger or a pen rather than by a mouse, which
 * is what allows it a looser hand.
 * @param pointerType - What made the press, as `PointerEvent.pointerType`
 * names it; absent for a mouse.
 * @returns Whether it was a finger or a pen.
 */
export function isTouchPointer(pointerType?: string): boolean {
  return pointerType === 'touch' || pointerType === 'pen';
}

/**
 * Whether a press went nowhere: less than its pointer's `minimumDrag` across,
 * and less than that down.
 *
 * Both axes, because a drag of one pixel across and three hundred down asks for
 * no window but is plainly a gesture that was made. Measured as the hand made
 * it, before any clamping to the plot: a gesture that ran out over the tick
 * labels travelled however far it travelled.
 * @param drag - The gesture as it was let go, in user units of the SVG.
 * @returns Whether it is a click (or a tap) rather than a drag.
 */
export function wentNowhere(drag: DragBox): boolean {
  const slop = minimumDrag(drag.pointerType);
  return (
    Math.abs(drag.toX - drag.fromX) < slop &&
    Math.abs(drag.toY - drag.fromY) < slop
  );
}

/**
 * Whether a drag has left the level it started on by enough to ask for the y
 * axis as well.
 *
 * Measured as the hand made it, before any clamping to the plot: a drag that ran
 * out over the tick labels travelled however far it travelled. Nothing is
 * latched — the answer is read off the two corners and nothing else — so a
 * reader who drifted down and came back up is promised a band again, and the
 * preview says so while the button is still down.
 * @param drag - The drag being made or released, in user units of the SVG.
 * @returns Whether the height comes along.
 */
export function draggedBeyondLevel(drag: DragBox): boolean {
  return Math.abs(drag.toY - drag.fromY) >= DUAL_ZOOM_TRAVEL;
}

/**
 * Whether a drag let go here asks for the y axis as well.
 *
 * The baseline, not the bottom of the plot: on a mirrored chart zero runs across
 * the middle, so a drag that dips into the reflected half has crossed it, and on
 * an ordinary chart the same test means the pointer went below the axis and out
 * into the margin. One rule, two gestures that both read as "and take the height
 * with you".
 *
 * **Which way "past" points depends on which side of the baseline the data is
 * on**, which is what `pointsDown` says. Features that stand up out of a
 * baseline at the foot of the plot — mass sticks, absorbance bands — are passed
 * by going below it. Percent transmittance hangs down from 100, which sits near
 * the top of the plot, so there the gesture is a drag released *above* the
 * baseline; asking the other question would answer yes almost everywhere in the
 * plot and make every ordinary drag take the value axis with it.
 * @param pointerY - Where the pointer is, in user units of the SVG.
 * @param yScale - The y axis as it is currently zoomed.
 * @param baseline - The value the gesture is judged against. Defaults to `0`.
 * @param pointsDown - Whether the data hangs below the baseline. Defaults to
 * `false`.
 * @returns Whether the y axis comes along.
 */
export function releasedBeyondBaseline(
  pointerY: number,
  yScale: ChartScale,
  baseline = DEFAULT_Y_AXIS_RULES.baseline,
  pointsDown = DEFAULT_Y_AXIS_RULES.pointsDown,
): boolean {
  const atBaseline = chartPixel(yScale, baseline);
  // SVG counts pixels downwards, so "above the baseline" is the smaller pixel.
  return pointsDown ? pointerY < atBaseline : pointerY > atBaseline;
}
