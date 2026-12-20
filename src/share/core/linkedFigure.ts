/**
 * The figure a page was opened on, carried whole by the link itself:
 * `?figure=<token>`, as `figureLink` writes it into every figure of the
 * family. Read once, as the page loads: a router may rewrite the address, and
 * drop what it does not know, before anything gets to read it.
 */

import {
  formatQueryEntries,
  parseQueryEntries,
} from '../../router/core/query.ts';

/** The parameter a link carries a figure in. */
export const FIGURE_PARAM = 'figure';

/** How long what waits for the figure waits at most, in milliseconds. */
export const LINKED_FIGURE_WAIT = 10_000;

const opened = readParam();
let settle: (() => void) | undefined;
const shown: Promise<void> =
  opened === undefined
    ? Promise.resolve()
    : new Promise((resolve) => {
        settle = resolve;
      });

/**
 * What the page's link carries in `?figure=`.
 * @returns The parameter's value, or `undefined` when the link names none.
 */
export function linkedFigureValue(): string | undefined {
  return opened;
}

/**
 * Whether the page was opened on a figure its link carries, which neither the
 * last work nor a guide may take the place of.
 * @returns True when the link carries one, readable or not.
 */
export function opensLinkedFigure(): boolean {
  return opened !== undefined;
}

/**
 * Wait until the figure of the link is on screen, or could not be opened.
 * @returns Whether the page was opened on one: `false` at once on any other
 * page, `true` when it is done, after `LINKED_FIGURE_WAIT` at the latest.
 */
export async function linkedFigureShown(): Promise<boolean> {
  if (opened === undefined) return false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, LINKED_FIGURE_WAIT);
  });
  await Promise.race([shown, late]);
  clearTimeout(timer);
  return true;
}

/** Say that the figure of the link is on screen, or could not be opened. */
export function settleLinkedFigure(): void {
  settle?.();
}

/**
 * Take the figure out of the address, once the page keeps it as its own work:
 * a reload then opens that work, with what was changed since.
 */
export function forgetLinkedFigure(): void {
  if (opened === undefined) return;
  const { pathname, search, hash } = globalThis.location;
  if (!parseQueryEntries(search).some(([key]) => key === FIGURE_PARAM)) return;
  const query = withoutLinkedFigure(search);
  globalThis.history.replaceState(
    globalThis.history.state,
    '',
    `${pathname}${query === '' ? '' : `?${query}`}${hash}`,
  );
}

/**
 * A query string without the figure the page was opened on, which a link to
 * the page as it now stands must not open again.
 * @param search - The query string, with or without its `?`.
 * @returns The query string, without `?`.
 */
export function withoutLinkedFigure(search: string): string {
  return formatQueryEntries(
    parseQueryEntries(search).filter(([key]) => key !== FIGURE_PARAM),
  );
}

function readParam(): string | undefined {
  const location = globalThis.location as Location | undefined;
  const entry = parseQueryEntries(location?.search ?? '').find(
    ([key]) => key === FIGURE_PARAM,
  );
  return entry?.[1];
}
