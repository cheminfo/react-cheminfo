/**
 * The empty room a virtualised table leaves around the rows it actually drew.
 *
 * A table that draws twenty of five thousand rows must still be five thousand
 * rows tall, or the scrollbar would say the list is a screenful long and the
 * rows would jump under the thumb. Two empty rows carry that height — one above
 * the drawn ones, one below — which keeps every cell in the column layout the
 * browser computes for a real table, where absolutely positioning the rows
 * would not.
 *
 * A virtualiser counts every row from the top of what scrolls it — its region,
 * or the whole document — so the rows of a list that starts lower, under a
 * header sticking to the region's top or further down the page, are counted
 * that far lower: its scroll margin. The spacers are rows of the list itself,
 * so the margin is taken off them, once, here.
 */

/** Where one drawn row sits, in pixels from the top of what scrolls the list. */
export interface RowPlacement {
  /** Its top edge. */
  start: number;
  /** Its bottom edge. */
  end: number;
}

/** The two empty rows standing in for everything that was not drawn. */
export interface RowSpacers {
  /** How tall the one above the drawn rows is, in pixels. */
  before: number;
  /** How tall the one below them is. */
  after: number;
}

/** A row a virtualiser lays out to be drawn: where it is in the list, and where it sits. */
export interface VirtualRowItem extends RowPlacement {
  /** Its place in the list's order. */
  index: number;
}

/** The rows a virtualised table draws, and the empty room around them. */
export interface DrawnRows extends RowSpacers {
  /** The indices of the rows to draw, in the order they are listed. */
  indices: number[];
}

/**
 * The rows a virtualiser lays out, as a table draws them: their indices, and
 * the spacers standing in for every other row.
 * @param items - The rows laid out, in order, as the virtualiser places them.
 * @param total - How tall the whole list is, in pixels: the virtualiser's
 *   total size, which leaves the scroll margin out.
 * @param scrollMargin - How far below the top of what scrolls it the list
 *   starts, in pixels: what the virtualiser was told its scroll margin is.
 * @returns The indices to draw, and the height of each spacer.
 */
export function drawnRows(
  items: readonly VirtualRowItem[],
  total: number,
  scrollMargin: number,
): DrawnRows {
  const indices: number[] = [];
  for (const item of items) indices.push(item.index);
  return { indices, ...rowSpacers(items, total, scrollMargin) };
}

/**
 * The height of the empty row above the drawn rows and of the one below.
 *
 * With nothing drawn — the first render, before the scroll region has been
 * measured, and every render of an empty table — the whole list becomes the
 * lower spacer. That is what gives the region a scrollbar of the right length
 * on the render before it knows which rows are in view, instead of a table that
 * measures nothing because it is showing nothing.
 * @param drawn - The rows being drawn, in order.
 * @param total - How tall the whole list is, in pixels.
 * @param scrollMargin - How far below the top of what scrolls it the list
 *   starts, which the rows' places count and the spacers do not: 0, the
 *   default, for a list at the very top.
 * @returns The height of each spacer.
 */
export function rowSpacers(
  drawn: readonly RowPlacement[],
  total: number,
  scrollMargin = 0,
): RowSpacers {
  const first = drawn[0];
  const last = drawn.at(-1);
  if (first === undefined || last === undefined) {
    return { before: 0, after: Math.max(0, total) };
  }
  return {
    before: first.start - scrollMargin,
    after: Math.max(0, total - (last.end - scrollMargin)),
  };
}
