/**
 * What the floating toolbars of the molecule canvas share: where their
 * tooltips open, and the card each one sits on.
 */

import type { CSSProperties } from 'react';

/** Where a tooltip of the floating toolbars opens: away from the canvas edge. */
export const TOOLBAR_TOOLTIP_PROPS = { placement: 'right' } as const;

/** A card of the floating toolbars, taking the clicks its column lets through. */
export const TOOLBAR_CARD_STYLE: CSSProperties = {
  padding: 0,
  pointerEvents: 'auto',
};
