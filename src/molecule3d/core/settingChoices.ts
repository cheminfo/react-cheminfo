/**
 * What the pickers of the 3D molecule viewer offer: the representations and
 * the surface colourings, with their names, and the checks narrowing a stored
 * string to one of them.
 */

/** Ways the model can be drawn, in the order the picker offers them. */
export const REPRESENTATIONS = [
  'ball-and-stick',
  'spacefill',
  'stick',
] as const;

/** One of {@link REPRESENTATIONS}. */
export type RepresentationId = (typeof REPRESENTATIONS)[number];

/** Human names for the representation picker. */
export const REPRESENTATION_LABELS: Record<RepresentationId, string> = {
  'ball-and-stick': 'Ball and stick',
  spacefill: 'Spacefill',
  stick: 'Sticks',
};

/** Ways the surface can be coloured, in the order the picker offers them. */
export const SURFACE_COLORINGS = ['uniform', 'element', 'polarity'] as const;

/** One of {@link SURFACE_COLORINGS}. */
export type SurfaceColoringId = (typeof SURFACE_COLORINGS)[number];

/** Human names for the surface colouring picker. */
export const SURFACE_COLORING_LABELS: Record<SurfaceColoringId, string> = {
  uniform: 'Uniform',
  element: 'Element',
  polarity: 'Polarity',
};

/**
 * The colours of `polarity` mode. Positive: cations, and hydrogens bonded to
 * nitrogen or oxygen. Negative: anions, nitrogen and oxygen. Neutral: the rest.
 * Scene colours: WebGL cannot read a CSS custom property.
 */
export const SURFACE_CHARGE_COLORS = {
  positive: '#dc2626', // tokens-ok
  negative: '#2563eb', // tokens-ok
  neutral: '#9ca3af', // tokens-ok
} as const;

/**
 * Narrow an arbitrary string — a stored preference, a picker's value — to a
 * representation.
 * @param value - Candidate representation id.
 * @returns True when it is one of {@link REPRESENTATIONS}.
 */
export function isRepresentationId(value: string): value is RepresentationId {
  for (const representation of REPRESENTATIONS) {
    if (representation === value) return true;
  }
  return false;
}

/**
 * Narrow an arbitrary string to a surface colouring.
 * @param value - Candidate colouring id.
 * @returns True when it is one of {@link SURFACE_COLORINGS}.
 */
export function isSurfaceColoringId(value: string): value is SurfaceColoringId {
  for (const coloring of SURFACE_COLORINGS) {
    if (coloring === value) return true;
  }
  return false;
}
