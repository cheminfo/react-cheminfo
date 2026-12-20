/**
 * Where the f block goes back into an 18-column table: one bold line in the
 * gutter between groups 2 and 3, from period 6 down past the two rows the
 * series were lifted out onto, with an arrowhead in the gap between them
 * pointing up. The rows start in the column the line runs down, so the line
 * says both where they come from and where they go.
 */

import type { CSSProperties, ReactElement } from 'react';

import { TOKEN } from '../../tokens/core/familyTokens.ts';
import type { InnerTransitionInsertion } from '../core/geometry.ts';

import { GRID_GAP } from './tableLayout.ts';
import { ofWidth } from './unit.ts';

/** What {@link InsertionMark} needs. */
export interface InsertionMarkProps {
  /** Where the f block goes in, and the rows it is drawn on. */
  insertion: InnerTransitionInsertion;
  /** 1 when the table draws its header strips, 0 otherwise. */
  offset: number;
}

/**
 * The mark of where the f block goes in.
 * @param props - See {@link InsertionMarkProps}.
 * @returns The line and its arrowhead, placed on the grid.
 */
export function InsertionMark(props: InsertionMarkProps): ReactElement {
  const { insertion, offset } = props;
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
          ...headSlotStyle,
          gridColumn: column,
          gridRow: `${String(gap)} / ${String(series)}`,
        }}
      >
        <div style={headStyle} />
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

// A point on the same gutter, from the top of the gap: the head touches the
// bottom of period 7.
const headSlotStyle = {
  justifySelf: 'start',
  marginLeft: -GRID_GAP / 2,
  marginTop: -GRID_GAP,
  pointerEvents: 'none',
  position: 'relative',
  width: 0,
  zIndex: 1,
} as const satisfies CSSProperties;

const headStyle = {
  borderBottom: `calc(${HEAD} * 0.8) solid ${TOKEN.textMuted}`,
  borderLeft: `calc(${HEAD} / 2) solid transparent`,
  borderRight: `calc(${HEAD} / 2) solid transparent`,
  height: 0,
  left: `calc(${HEAD} / -2)`,
  position: 'absolute',
  top: 0,
  width: 0,
} as const satisfies CSSProperties;
