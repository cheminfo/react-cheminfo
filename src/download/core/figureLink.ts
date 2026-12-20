/**
 * The link that opens a figure again from anywhere a picture can carry one: a
 * PDF, a Word document, a web page. The site's own address, with the state the
 * figure carries written into `?figure=`, so the site opens it as it was with
 * no file beside it and no server behind it.
 */

import {
  formatQueryEntries,
  parseQueryEntries,
} from '../../router/core/query.ts';
import { escapeAttribute } from '../../share/core/escape.ts';
import { FIGURE_PARAM } from '../../share/core/linkedFigure.ts';
import { EXAMPLE_PARAM } from '../../share/core/opensOn.ts';

import { readDrawingMetadata } from './drawingMetadata.ts';
import type { LinkedFigureContent, PackedFigure } from './figureLinkPacking.ts';
import { packLinkedFigure, unpackLinkedFigure } from './figureLinkPacking.ts';
import { findSource, readSourceTag } from './figureSourceMarkup.ts';
import type { FigureStates } from './figureState.ts';
import { readFigureStates } from './figureState.ts';
import type { FigureLinkLoss } from './linkedCurves.ts';
import { svgAttribute } from './svgMarkup.ts';

/**
 * The longest link a figure is given by default: what browsers, and the
 * servers of the family, all take.
 */
export const MAX_FIGURE_LINK = 7000;

/**
 * The longest link every program on every system hands to the browser whole:
 * Windows cuts an address at 2,083 characters when a program opens it.
 */
export const SAFE_FIGURE_LINK = 2000;

/** What stands for a figure whose link cannot carry it. */
const TOO_LARGE = 'too-large';

/**
 * How much of its figure a link carries: the `whole` of it, a `reduced` one —
 * rounded, thinned, or without its pictures — or `none`, when it is too large
 * and the link only opens the page.
 */
export type FigureLinkCarries = 'whole' | 'reduced' | 'none';

/** The link that opens a figure again. */
export interface FigureLink {
  /** The address. */
  href: string;
  /** How much of the figure it carries. */
  carries: FigureLinkCarries;
  /**
   * What a reduced link gave up.
   * @default undefined — nothing
   */
  loss?: FigureLinkLoss;
}

/** How long a link may be. */
export interface FigureLinkOptions {
  /**
   * The most characters the whole address may take.
   * @default MAX_FIGURE_LINK
   */
  maxLength?: number;
}

/** What a page was asked to open by the `?figure=` of its link. */
export type LinkedFigure =
  | ({ status: 'figure' } & LinkedFigureContent)
  /** The figure was too large for a link, so the link says only that. */
  | { status: 'too-large' }
  /** The link lost its end on the way. */
  | { status: 'cut' }
  /** The link carries no figure that reads. */
  | { status: 'unreadable' };

/**
 * The link that opens a figure again, made from what the figure carries, as
 * short as asked.
 * @param svg - The figure, as an SVG document.
 * @param options - See {@link FigureLinkOptions}.
 * @returns The link, or `undefined` for a figure that names no page, or
 * carries nothing its site opens it from.
 */
export async function figureLink(
  svg: string,
  options: FigureLinkOptions = {},
): Promise<FigureLink | undefined> {
  const carried = await readFigureStates(svg);
  const found = carried === undefined ? findSource(svg) : undefined;
  const href =
    carried?.href ?? (found ? readSourceTag(found)?.href : undefined);
  return href === undefined
    ? undefined
    : linkTo({ href, ...carried }, svg, options);
}

/**
 * The link that opens a figure again, made from its state before the figure
 * carries it.
 * @param source - The page that drew it, and the state it opens from.
 * @param svg - The figure, which may keep its drawing in its own metadata.
 * @param options - See {@link FigureLinkOptions}.
 * @returns The link, or `undefined` for a figure its site cannot open again.
 */
export async function linkTo(
  source: FigureStates & { href: string },
  svg: string,
  options: FigureLinkOptions = {},
): Promise<FigureLink | undefined> {
  const { href, data, view } = source;
  const { maxLength = MAX_FIGURE_LINK } = options;
  const drawing = data === undefined ? readDrawingMetadata(svg) : undefined;
  if (data === undefined && view === undefined && drawing === undefined) {
    return undefined;
  }
  const states = { ...(data && { data }), ...(view && { view }) };
  const content = drawing === undefined ? { states } : { states, drawing };
  const start = withoutFigure(href);
  const budget = maxLength - start.length - tokenPrefix(maxLength).length;
  const packed = await packLinkedFigure(content, budget);
  if (packed === undefined) {
    const named = `${start}${TOO_LARGE}`;
    return { href: named.length > maxLength ? href : named, carries: 'none' };
  }
  return carrying(start, packed);
}

/**
 * The link a figure states, written there as it was saved.
 * @param svg - The figure, as an SVG document, from anywhere.
 * @returns The link, or `undefined` when the figure states none to the page
 * it names.
 */
export function readFigureLink(svg: string): string | undefined {
  const found = findSource(svg);
  if (found === undefined) return undefined;
  const source = readSourceTag(found);
  const link = svgAttribute(found.tag, 'link');
  if (source === undefined || link === undefined || !URL.canParse(link)) {
    return undefined;
  }
  const page = new URL(source.href);
  const target = new URL(link);
  return target.origin === page.origin && target.pathname === page.pathname
    ? link
    : undefined;
}

/**
 * The attribute a figure states its link in.
 * @param link - The link, or `undefined` for a figure without one.
 * @returns The attribute, or an empty text.
 */
export function linkAttribute(link: FigureLink | undefined): string {
  return link === undefined ? '' : ` link="${escapeAttribute(link.href)}"`;
}

/**
 * Read what a page's `?figure=` carries.
 * @param value - The value of the parameter.
 * @returns The figure, or why there is none.
 */
export async function readLinkedFigure(value: string): Promise<LinkedFigure> {
  if (value === TOO_LARGE) return { status: 'too-large' };
  const parts = /^(?<length>[\da-z]+)\.(?<token>[\w-]*)/.exec(value)?.groups;
  const length = Number.parseInt(parts?.length ?? '', 36);
  const token = parts?.token ?? '';
  if (isCutShort(value, length, token)) return { status: 'cut' };
  try {
    // What a reader glued to the end of the address is not of the figure.
    const content = await unpackLinkedFigure(token.slice(0, length));
    return { status: 'figure', ...content };
  } catch {
    return { status: 'unreadable' };
  }
}

// The token says how long it is, so a link that lost its end is told from one
// that never held a figure.
function isCutShort(value: string, length: number, token: string): boolean {
  if (TOO_LARGE.startsWith(value)) return true;
  if (Number.isNaN(length)) return /^[\da-z]+$/.test(value);
  return token.length < length;
}

function carrying(start: string, packed: PackedFigure): FigureLink {
  const { token, loss } = packed;
  const href = `${start}${tokenPrefix(token.length)}${token}`;
  return loss === undefined
    ? { href, carries: 'whole' }
    : { href, carries: 'reduced', loss };
}

function tokenPrefix(length: number): string {
  return `${length.toString(36)}.`;
}

// The figure goes last: a program that cuts a link leaves the page's own
// address whole. An example the page was opened on is not named beside it,
// since it would be opened over the figure made from it.
function withoutFigure(href: string): string {
  const { origin, pathname, search } = new URL(href);
  const kept = formatQueryEntries(
    parseQueryEntries(search).filter(([key]) => key !== EXAMPLE_PARAM),
  );
  const start = kept === '' ? '' : `${kept}&`;
  return `${origin}${pathname}?${start}${FIGURE_PARAM}=`;
}
