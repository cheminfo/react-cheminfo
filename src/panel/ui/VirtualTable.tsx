import { HTMLTable } from '@blueprintjs/core';
import type {
  CSSProperties,
  HTMLAttributes,
  ReactElement,
  ReactNode,
  RefObject,
} from 'react';
import { useImperativeHandle, useRef } from 'react';

import type { RevealRowOptions } from './useVirtualRows.ts';
import { useVirtualRows } from './useVirtualRows.ts';

/** One column of a {@link VirtualTable}. */
export interface VirtualTableColumn {
  /** What identifies it among the columns. */
  id: string;
  /** What its header shows. */
  header: ReactNode;
  /**
   * What its cell of a row shows.
   * @param row - The row, in the table's order.
   * @returns The cell's content.
   */
  cell: (row: number) => ReactNode;
}

/** What a table hands out: the row it is asked to bring into view. */
export interface VirtualTableHandle {
  /**
   * Bring a row into view when any part of it is hidden: to the middle of the
   * rows under the header, then through every box around the table.
   * @param row - The row, in the table's order.
   * @param options - See {@link RevealRowOptions}.
   */
  reveal: (row: number, options?: RevealRowOptions) => void;
}

/** What {@link VirtualTable} shows. */
export interface VirtualTableProps {
  /** How many rows it lists. */
  rows: number;
  /** Its columns, in order. */
  columns: readonly VirtualTableColumn[];
  /**
   * What one row is worth before one has been drawn, CSS pixels: a row
   * brought in from afar is placed on it, so rows drawn this tall land it in
   * the exact middle of the rows' view.
   */
  rowHeight: number;
  /**
   * The key of a row, so a row keeps its element when the order changes.
   * @default the row's place in the order
   */
  rowKey?: (row: number) => string | number;
  /**
   * The attributes of a row's `<tr>`: its style, its handlers, its state.
   * @default none
   */
  rowProps?: (row: number) => HTMLAttributes<HTMLTableRowElement>;
  /**
   * The style of every cell.
   * @default none
   */
  cellStyle?: CSSProperties;
  /**
   * What the table says when it lists no row.
   * @default nothing
   */
  empty?: ReactNode;
  /**
   * Where the table hands out its {@link VirtualTableHandle}.
   * @default none
   */
  handle?: RefObject<VirtualTableHandle | null>;
}

/**
 * A table drawing only the rows in view, under a header that sticks to its
 * top, filling the box it is given and scrolling inside it: Blueprint's
 * compact table, its rows measured as they are drawn. The line under the
 * header is the header's own, so it stays put while the rows scroll; and the
 * table brings a row into view when asked (`handle`), without anyone reading
 * its markup.
 * @param props - See {@link VirtualTableProps}.
 * @returns The table.
 */
export function VirtualTable(props: VirtualTableProps): ReactElement {
  const { rows, columns, rowHeight, cellStyle, empty, handle } = props;
  const { rowKey = (row: number) => row, rowProps = () => ({}) } = props;
  const region = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLTableSectionElement>(null);
  const drawn = useVirtualRows(region, rows, rowHeight, { head });
  useImperativeHandle(handle, () => ({ reveal: drawn.reveal }), [drawn.reveal]);
  // Blueprint rules the top of the first row of a body: here that row is a
  // spacer or the first row drawn, which scroll, so its cells draw no line.
  const first = drawn.before > 0 ? -1 : drawn.indices[0];
  const unruled = { ...cellStyle, boxShadow: 'none' };
  return (
    <div ref={region} style={REGION_STYLE}>
      <HTMLTable compact>
        <thead ref={head} style={HEAD_STYLE}>
          <tr style={HEAD_ROW_STYLE}>
            {columns.map((column) => (
              <th key={column.id}>{column.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {drawn.before > 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                style={{ height: drawn.before, boxShadow: 'none', padding: 0 }}
              />
            </tr>
          ) : null}
          {drawn.indices.map((row) => (
            <tr
              key={rowKey(row)}
              ref={drawn.measure}
              data-index={row}
              {...rowProps(row)}
            >
              {columns.map((column) => (
                <td key={column.id} style={row === first ? unruled : cellStyle}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
          {rows === 0 ? (
            <tr>
              <td colSpan={columns.length} style={EMPTY_STYLE}>
                {empty}
              </td>
            </tr>
          ) : null}
          {drawn.after > 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                style={{ height: drawn.after, padding: 0 }}
              />
            </tr>
          ) : null}
        </tbody>
      </HTMLTable>
    </div>
  );
}

/** The box the rows scroll in: all the room the table is given. */
const REGION_STYLE: CSSProperties = { height: '100%', overflow: 'auto' };

/** The header, over the rows while they scroll. */
const HEAD_STYLE: CSSProperties = {
  position: 'sticky',
  top: 0,
  zIndex: 1,
  background: 'var(--surface)',
};

/** The line under the header, drawn by the header so it never scrolls away. */
const HEAD_ROW_STYLE: CSSProperties = {
  boxShadow: 'inset 0 -1px var(--border)',
};

/** What a table listing nothing says, centred under its header. */
const EMPTY_STYLE: CSSProperties = {
  boxShadow: 'none',
  textAlign: 'center',
  color: 'var(--text-muted)',
};
