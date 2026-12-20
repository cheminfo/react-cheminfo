/**
 * Where the two rows under an 18-column table come from, the way a wall chart
 * prints it: one band down group 3, from period 6 to the rows, reading the
 * atomic numbers of each series where it was lifted out and, on a table with
 * headers, the period of each row beside it.
 */

import type { CSSProperties, ReactElement } from 'react';

import { TOKEN } from '../../tokens/core/familyTokens.ts';
import type {
  InnerTransitionInsertion,
  TableGeometry,
} from '../core/geometry.ts';
import { INNER_TRANSITION_STARTS } from '../core/geometry.ts';

import { headerStyle } from './headerStyles.ts';
import { ofWidth } from './unit.ts';

/** What {@link InsertionBand} needs. */
export interface InsertionBandProps {
  /** The form of the table, for its rows and the length of each series. */
  geometry: TableGeometry;
  /** Where the series were lifted out of. */
  insertion: InnerTransitionInsertion;
  /** Whether the table draws its header strips. */
  headers: boolean;
}

/**
 * The band, and what is written on it.
 * @param props - See {@link InsertionBandProps}.
 * @returns The band, placed on the grid.
 */
export function InsertionBand(props: InsertionBandProps): ReactElement {
  const { geometry, insertion, headers } = props;
  const offset = headers ? 1 : 0;
  const column = insertion.column + offset;
  const first = insertion.row + offset;
  const last = insertion.seriesRow + insertion.rowSpan + offset;

  return (
    <>
      <div
        aria-hidden="true"
        data-testid="f-block-insertion"
        style={{
          ...bandStyle,
          gridColumn: column,
          gridRow: `${String(first)} / ${String(last)}`,
        }}
      />
      {INNER_TRANSITION_STARTS.map((start, index) => (
        <div
          key={start}
          aria-hidden="true"
          style={{
            ...rangeStyle,
            gridColumn: column,
            gridRow: first + index,
          }}
        >
          {`${String(start)}–${String(start + geometry.innerTransitionLength - 1)}`}
        </div>
      ))}
      {headers
        ? geometry.innerTransitionRows.map(({ row, period }) => (
            <div
              key={row}
              style={{
                ...periodStyle,
                gridColumn: column,
                gridRow: row + offset,
              }}
            >
              {period}
            </div>
          ))
        : null}
    </>
  );
}

const bandStyle = {
  background: TOKEN.textMuted,
  borderRadius: 3,
  pointerEvents: 'none',
} as const satisfies CSSProperties;

// No floor on the type, unlike the rest of the table: the widest of the two is
// as wide as the band, and a floor would run it over the cells on either side.
const rangeStyle = {
  alignItems: 'center',
  color: TOKEN.surface,
  display: 'flex',
  fontSize: ofWidth(1.25),
  fontVariantNumeric: 'tabular-nums',
  justifyContent: 'center',
  minWidth: 0,
  pointerEvents: 'none',
  whiteSpace: 'nowrap',
} as const satisfies CSSProperties;

const periodStyle = {
  ...headerStyle,
  color: TOKEN.surface,
  justifyContent: 'flex-end',
  paddingRight: ofWidth(0.8),
  pointerEvents: 'none',
} as const satisfies CSSProperties;
