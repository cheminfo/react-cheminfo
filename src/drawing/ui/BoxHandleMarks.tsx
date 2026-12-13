/**
 * The handles of a box selected on its own, a picture or a box graphic: eight
 * squares that stretch it, and a ring above it, on a stem, that turns it.
 */

import type { ReactElement } from 'react';

import { pictureHandles } from '../core/pictureHandles.ts';
import type { TurnedBox } from '../core/pictures.ts';
import { pictureToDrawing } from '../core/pictures.ts';

import { HandleMark } from './DashedOutline.tsx';

/** Props of {@link BoxHandleMarks}. */
export interface BoxHandleMarksProps {
  /** The box, turned about its centre. */
  box: TurnedBox;
  /** Points per screen pixel, so the handles keep their size when zoomed. */
  pixel: number;
}

/**
 * The nine handles of a box selected on its own, turned with it.
 * @param props - See {@link BoxHandleMarksProps}.
 * @returns The handles.
 */
export function BoxHandleMarks(props: BoxHandleMarksProps): ReactElement {
  const { box, pixel } = props;
  const stem = pictureToDrawing(box, { x: 0, y: -box.height / 2 });
  return (
    <>
      {pictureHandles(box, pixel).map(({ handle, point }) => (
        <HandleMark
          key={handle}
          handle={handle}
          point={point}
          pixel={pixel}
          rotation={box.rotation ?? 0}
          stem={stem}
        />
      ))}
    </>
  );
}
