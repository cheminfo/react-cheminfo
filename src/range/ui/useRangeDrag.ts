import type { NumberRange } from '@blueprintjs/core';
import { useState } from 'react';

import type { RangeBounds, RangeHandles } from '../core/rangeBounds.ts';
import { sameRange } from '../core/rangeBounds.ts';
import type { RangeTrack } from '../core/rangeTrack.ts';
import {
  movedTrackRange,
  settleTrackHandles,
  trackHandles,
} from '../core/rangeTrack.ts';

/** The range before a drag began, and where its handles are now. */
interface Drag {
  from: RangeBounds;
  handles: RangeHandles;
}

/** What a range slider draws while its handles move, and how they move. */
export interface RangeDrag {
  /** Where the handles stand on the track. */
  handles: RangeHandles;
  /** The range to write under the track: the one dragged to, while a drag lasts. */
  shown: RangeBounds;
  /** For the slider's `onChange`: a step of a drag. */
  move: (next: NumberRange) => void;
  /** For the slider's `onRelease`: the drag settles. */
  release: (next: NumberRange) => void;
}

/** Handles with no track to stand on, never drawn. */
const NO_HANDLES: RangeHandles = [0, 0];

/**
 * The handles of a range slider: where they stand, what they stand for while
 * they are dragged, and the range they settle on.
 * @param value - The range in force.
 * @param track - The track, or `null` when none can be drawn.
 * @param onChange - Called once a drag settles on a different range.
 * @param onPreview - Called on every step of a drag.
 * @returns The handles, the range to show, and the slider's two callbacks.
 */
export function useRangeDrag(
  value: RangeBounds,
  track: RangeTrack | null,
  onChange: (range: RangeBounds) => void,
  onPreview: ((range: RangeBounds) => void) | undefined,
): RangeDrag {
  const [drag, setDrag] = useState<Drag | null>(null);
  const handles =
    drag?.handles ?? (track === null ? NO_HANDLES : trackHandles(value, track));
  const shown =
    drag === null || track === null
      ? value
      : movedTrackRange(drag.from, drag.handles, track);

  function move(next: NumberRange) {
    if (track === null) return;
    const from = drag?.from ?? value;
    const settled = settleTrackHandles(next, from, track);
    setDrag({ from, handles: settled });
    onPreview?.(movedTrackRange(from, settled, track));
  }

  function release(next: NumberRange) {
    if (track === null) return;
    const from = drag?.from ?? value;
    const settled = settleTrackHandles(next, from, track);
    const range = movedTrackRange(from, settled, track);
    setDrag(null);
    if (!sameRange(range, from)) onChange(range);
  }

  return { handles, shown, move, release };
}
