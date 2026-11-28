import type { ReactElement, ReactNode } from 'react';

import { useOverlaySurface } from './overlaySurface.ts';

/** What {@link OverlayTogether} holds. */
export interface OverlayTogetherProps {
  /** The controls that belong together: a value and the pin beside it. */
  children: ReactNode;
}

/**
 * Controls of a bar that wrap as one: on a bar too narrow for its row, they
 * go to the next line together, never a value on one line and the button
 * acting on it on another. Spaced as the bar spaces its controls.
 * @param props - See {@link OverlayTogetherProps}.
 * @returns The group.
 */
export function OverlayTogether(props: OverlayTogetherProps): ReactElement {
  const { metrics } = useOverlaySurface();
  return (
    <span
      style={{
        display: 'inline-flex',
        flexWrap: 'nowrap',
        alignItems: 'center',
        gap: metrics.gap,
      }}
    >
      {props.children}
    </span>
  );
}
