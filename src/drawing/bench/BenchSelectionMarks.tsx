/**
 * What a bench draws over the figure and never saves: the frame around the
 * selection with its handles, and the box or the loop a selection is dragged
 * out with. All of it is drawn from the pieces draw uses; a frame whose
 * selection does not scale or does not turn is drawn without the handles it
 * does not offer.
 */

import type { ReactElement } from 'react';

import { frameHandles } from '../core/selectionFrame.ts';
import type { Box, Point } from '../core/types.ts';
import { DashedOutline, HandleMark } from '../ui/DashedOutline.tsx';
import { FrameMarks } from '../ui/FrameMarks.tsx';

import type { BenchMarquee } from './pickArea.ts';

/** Which handles of its frame a selection offers. */
export interface BenchHandles {
  /** Whether its corners scale it. */
  scales: boolean;
  /** Whether the round handle turns it. */
  turns: boolean;
}

/** What the bench draws of the selection's frame. */
export interface BenchFrameShown {
  /**
   * The frame with its handles, while nothing drags it.
   * @default undefined — no frame
   */
  frame?: Box;
  /**
   * Where its corners went, while a handle is dragged.
   * @default undefined — the frame as it stands
   */
  corners?: Point[];
  /**
   * The handles it offers.
   * @default every handle: its corners scale it and the round handle turns it
   */
  handles?: BenchHandles;
}

/** What {@link BenchSelectionMarks} draws. */
export interface BenchSelectionMarksProps {
  /** The frame around the selection, if any. */
  frame: BenchFrameShown | null;
  /** The box or the loop being dragged out, if any. */
  marquee: BenchMarquee | null;
  /** Points per screen pixel, so the marks keep their size. */
  pixel: number;
}

const ALL_HANDLES: BenchHandles = { scales: true, turns: true };

/**
 * The marks of the selection.
 * @param props - See {@link BenchSelectionMarksProps}.
 * @returns The marks, or nothing.
 */
export function BenchSelectionMarks(
  props: BenchSelectionMarksProps,
): ReactElement | null {
  const { frame, marquee, pixel } = props;
  if (!frame && !marquee) return null;
  return (
    <>
      {frame ? <Frame shown={frame} pixel={pixel} /> : null}
      {marquee ? (
        <g data-testid="selection-marquee">
          {'box' in marquee ? (
            <DashedOutline box={marquee.box} pixel={pixel} weight={1} />
          ) : (
            <DashedOutline points={marquee.loop} pixel={pixel} weight={1} />
          )}
        </g>
      ) : null}
    </>
  );
}

function Frame(props: { shown: BenchFrameShown; pixel: number }): ReactElement {
  const { shown, pixel } = props;
  const { frame, corners, handles = ALL_HANDLES } = shown;
  if (!frame || corners || (handles.scales && handles.turns)) {
    return <FrameMarks frame={frame} corners={corners} pixel={pixel} />;
  }
  return <PartialFrame frame={frame} handles={handles} pixel={pixel} />;
}

// The frame with the handles its selection offers alone.
function PartialFrame(props: {
  frame: Box;
  handles: BenchHandles;
  pixel: number;
}): ReactElement {
  const { frame, handles, pixel } = props;
  const offered = frameHandles(frame, pixel).filter(({ handle }) =>
    handle === 'rotate' ? handles.turns : handles.scales,
  );
  return (
    <g data-testid="selection-frame">
      <DashedOutline box={frame} pixel={pixel} />
      {offered.map(({ handle, point }) => (
        <HandleMark
          key={handle}
          handle={handle}
          point={point}
          pixel={pixel}
          stem={{ x: point.x, y: frame.y }}
        />
      ))}
    </g>
  );
}
