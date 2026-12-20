/**
 * Where the f block goes back into an 18-column table, as a rail or a band.
 *
 * The rail is one bold line in the gutter between groups 2 and 3, from period 6
 * down past the two rows the series were lifted out onto, with an arrowhead in
 * the gap between them pointing up. The rows start in the column the line runs
 * down, so the line says both where they come from and where they go. The band
 * is in `InsertionBand.tsx`.
 */

import type { CSSProperties, ReactElement } from 'react';

import { TOKEN } from '../../tokens/core/familyTokens.ts';
import type { TableGeometry } from '../core/geometry.ts';

import { InsertionBand } from './InsertionBand.tsx';
import { GRID_GAP } from './tableLayout.ts';
import { ofWidth } from './unit.ts';

/** What {@link InsertionMark} needs. */
export interface InsertionMarkProps {
  /** The form of the table, which says where the f block goes in. */
  geometry: TableGeometry;
  /** Whether the table draws its header strips. */
  headers: boolean;
}

/**
 * The mark of where the f block goes in.
 * @param props - See {@link InsertionMarkProps}.
 * @returns The rail or the band, placed on the grid; nothing for a table that
 * keeps the f block in its periods.
 */
export function InsertionMark(props: InsertionMarkProps): ReactElement | null {
  const { geometry, headers } = props;
  const { insertion } = geometry;
  if (insertion === null) return null;
  if (insertion.form === 'band') {
    return (
      <InsertionBand
        geometry={geometry}
        insertion={insertion}
        headers={headers}
      />
    );
  }

  const offset = headers ? 1 : 0;
  const column = insertion.column + offset;
  const first = insertion.row + offset;
  const gap = insertion.row + insertion.rowSpan + offset;
  const series = insertion.seriesRow + offset;
  const last = series + insertion.rowSpan;

  return (
    <>
      <div
        aria-hidden="true"
        data-testid="f-block-insertion"
        style={{
          ...lineStyle,
          gridColumn: column,
          gridRow: `${String(first)} / ${String(last)}`,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          ...headStyle,
          gridColumn: column,
          gridRow: `${String(gap)} / ${String(series)}`,
        }}
      >
        <svg viewBox="0 0 10 8" width="100%" height="100%" display="block">
          <path d="M5 0 10 8H0Z" fill={TOKEN.textMuted} />
        </svg>
      </div>
    </>
  );
}

/** Width of the line: a share of the table, never thinner than 3 px. */
const LINE = `max(3px, ${ofWidth(0.3)})`;

/** Width of the arrowhead at its base: wide enough to stand out of the line. */
const HEAD = `max(11px, ${ofWidth(1.1)})`;

// Centred on the gutter left of the column, which is half a gap left of it.
const lineStyle = {
  alignSelf: 'stretch',
  background: TOKEN.textMuted,
  borderRadius: LINE,
  justifySelf: 'start',
  marginLeft: `calc(${String(-GRID_GAP / 2)}px - ${LINE} / 2)`,
  pointerEvents: 'none',
  width: LINE,
  zIndex: 1,
} as const satisfies CSSProperties;

// Centred on the same gutter, from the top of the gap: the head touches the
// bottom of period 7. It is a drawing rather than a box of borders because a
// saved figure paints a box's top border only.
const headStyle = {
  alignSelf: 'start',
  height: `calc(${HEAD} * 0.8)`,
  justifySelf: 'start',
  marginLeft: `calc(${String(-GRID_GAP / 2)}px - ${HEAD} / 2)`,
  marginTop: -GRID_GAP,
  pointerEvents: 'none',
  width: HEAD,
  zIndex: 1,
} as const satisfies CSSProperties;
