/**
 * The adjust handles of a box graphic selected on its own: a diamond on each
 * value of its shape a drag can change, and on the corner radius of a rounded
 * rectangle. The diamond tells them apart from the square stretch handles and
 * from the filled points of a curve.
 */

import type { ReactElement } from 'react';

import type { AdjustHandle } from '../core/adjustHandles.ts';
import { adjustHandles } from '../core/adjustHandles.ts';
import type { DrawBoxGraphic } from '../core/graphics.ts';

/** How far across a diamond is drawn, corner to corner, in screen pixels. */
const DIAMOND_SIZE = 9;

/** How far across the diamond under the pointer is drawn, in screen pixels. */
const HOVERED_DIAMOND_SIZE = 11;

/** Props of {@link AdjustHandleMarks}. */
export interface AdjustHandleMarksProps {
  /** The box graphic whose handles are drawn. */
  graphic: DrawBoxGraphic;
  /** Points per screen pixel, so the handles keep their size when zoomed. */
  pixel: number;
  /**
   * The handle under the pointer, drawn larger.
   * @default undefined — none
   */
  hovered?: AdjustHandle;
}

/**
 * The adjust handles of a box graphic, turned with it. Each carries its handle
 * as `data-adjust`.
 * @param props - See {@link AdjustHandleMarksProps}.
 * @returns The handles; nothing for a graphic that has none.
 */
export function AdjustHandleMarks(props: AdjustHandleMarksProps): ReactElement {
  const { graphic, pixel, hovered } = props;
  const rotation = graphic.rotation ?? 0;
  return (
    <>
      {adjustHandles(graphic, pixel).map(({ handle, point }) => {
        const { x, y } = point;
        const across = handle === hovered ? HOVERED_DIAMOND_SIZE : DIAMOND_SIZE;
        const half = (across * pixel) / 2;
        return (
          <polygon
            key={handle}
            className="draw-handle draw-handle--adjust"
            data-adjust={handle}
            points={`${x},${y - half} ${x + half},${y} ${x},${y + half} ${x - half},${y}`}
            strokeWidth={pixel * 1.5}
            transform={rotation ? `rotate(${rotation} ${x} ${y})` : undefined}
          />
        );
      })}
    </>
  );
}
