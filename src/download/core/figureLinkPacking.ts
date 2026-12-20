/**
 * The state of a figure packed into the few thousand characters a link holds.
 *
 * Whole when it fits. Otherwise only its measured curves are written with
 * less — rounded a little more at each attempt, then with fewer of their
 * points — and what was given up travels with them, so the page that opens the
 * link says it. Nothing else of a figure is ever rounded: a figure still too
 * large once its curves are as small as they get is not put in a link at all.
 */

import {
  fromBase64Url,
  pipeBytes,
  toBase64Url,
} from '../../share/core/linkBytes.ts';

import { CurveReader, writeNumber } from './curveBytes.ts';
import { findCurves } from './curveSearch.ts';
import type { FigureStates, SiteState } from './figureState.ts';
import type {
  CurveDetail,
  FigureLinkLoss,
  WrittenCurves,
} from './linkedCurves.ts';
import { readCurves, withCurves, writeCurves } from './linkedCurves.ts';

/** What a link carries of a figure. */
export interface LinkedFigureContent {
  /** The state the site opens it from. */
  states: Pick<FigureStates, 'data' | 'view'>;
  /**
   * The drawing of a figure that keeps it in its own metadata, as draw does.
   * @default undefined — the state is all there is
   */
  drawing?: unknown;
  /**
   * What was given up to make it fit.
   * @default undefined — nothing
   */
  loss?: FigureLinkLoss;
}

/** A figure packed for a link. */
export interface PackedFigure {
  /** The figure, in the URL-safe base64 alphabet. */
  token: string;
  /**
   * What was given up to make it fit.
   * @default undefined — nothing
   */
  loss?: FigureLinkLoss;
}

// From the closest to the measurement to the smallest.
const DETAILS: readonly CurveDetail[] = [
  { parts: 2 ** 16 },
  { parts: 2 ** 14 },
  { parts: 2 ** 12 },
  { parts: 2 ** 10 },
  { parts: 2 ** 9 },
  { parts: 2 ** 12, points: 4000 },
  { parts: 2 ** 12, points: 2000 },
  { parts: 2 ** 10, points: 1000 },
];
const LEAST: CurveDetail = { parts: 2 ** 9, points: 500 };

const UNTOUCHED: WrittenCurves = {
  marks: new Map(),
  headers: [],
  bytes: [],
  loss: {},
};

// Deflate never shrinks a state this much, so a larger one is not tried.
const HOPELESS = 64;

const LINK_VERSION = 1;

// Bound what a link made by hand can make the page read and inflate.
const MAX_READ_TOKEN = 32 * 1024;
const MAX_UNPACKED_BYTES = 4 * 1024 * 1024;

/**
 * Pack the state of a figure for a link.
 * @param content - The state, and the drawing of a figure that has its own.
 * @param budget - The most characters the token may take.
 * @returns The token and what it gave up, or `undefined` when the figure does
 * not fit whatever is given up.
 */
export async function packLinkedFigure(
  content: Omit<LinkedFigureContent, 'loss'>,
  budget: number,
): Promise<PackedFigure | undefined> {
  const { states, drawing } = content;
  const state = {
    data: stateEntry(states.data),
    view: stateEntry(states.view),
    drawing,
  };
  const { curves, pictures } = findCurves(state);
  const missing: FigureLinkLoss = pictures === 0 ? {} : { pictures };
  const whole = await writeToken(state, UNTOUCHED, missing, budget);
  if (whole !== undefined || curves.length === 0) return whole;
  const least = await pack(LEAST);
  if (least === undefined) return undefined;
  for (const detail of DETAILS) {
    // eslint-disable-next-line no-await-in-loop -- the first that fits is kept
    const packed = await pack(detail);
    if (packed !== undefined) return packed;
  }
  return least;

  function pack(detail: CurveDetail): Promise<PackedFigure | undefined> {
    const written = writeCurves(curves, detail);
    const loss = { ...written.loss, ...missing };
    return writeToken(state, written, loss, budget);
  }
}

/**
 * Read the state a link carries. The link may come from anywhere, so the site
 * checks what it holds as it would a file.
 * @param token - The token, as {@link packLinkedFigure} writes it.
 * @returns What it carries.
 * @throws {Error} When it carries no figure.
 */
export async function unpackLinkedFigure(
  token: string,
): Promise<LinkedFigureContent> {
  const packed = token.length > MAX_READ_TOKEN ? null : fromBase64Url(token);
  if (packed === null) throw new Error('The link holds no figure.');
  const reader = new CurveReader(
    await pipeBytes(
      packed,
      new DecompressionStream('deflate-raw'),
      MAX_UNPACKED_BYTES,
    ),
  );
  const json = reader.readBytes(reader.readNumber());
  const envelope = JSON.parse(new TextDecoder().decode(json)) as Record<
    string,
    unknown
  > | null;
  if (envelope?.v !== LINK_VERSION) {
    throw new Error('The link was written by another version.');
  }
  const curves = readCurves(envelope.curves, reader);
  const states: LinkedFigureContent['states'] = {};
  const data = readEntry(withCurves(envelope.data, curves));
  const view = readEntry(withCurves(envelope.view, curves));
  if (data !== undefined) states.data = data;
  if (view !== undefined) states.view = view;
  const content: LinkedFigureContent = { states };
  const drawing = withCurves(envelope.drawing, curves);
  if (drawing !== undefined) content.drawing = drawing;
  const loss = readLoss(envelope.loss);
  if (loss !== undefined) content.loss = loss;
  return content;
}

async function writeToken(
  state: object,
  written: WrittenCurves,
  loss: FigureLinkLoss,
  budget: number,
): Promise<PackedFigure | undefined> {
  const { marks, headers, bytes: points } = written;
  if (points.length > budget * HOPELESS) return undefined;
  const lost = Object.keys(loss).length > 0;
  const envelope = {
    v: LINK_VERSION,
    ...state,
    ...(headers.length > 0 && { curves: headers }),
    ...(lost && { loss }),
  };
  const json = new TextEncoder().encode(
    JSON.stringify(
      envelope,
      (_key, value: unknown) => marks.get(value) ?? value,
    ),
  );
  if (json.length > budget * HOPELESS) return undefined;
  const start: number[] = [];
  writeNumber(json.length, start);
  const bytes = new Uint8Array(start.length + json.length + points.length);
  bytes.set(start);
  bytes.set(json, start.length);
  bytes.set(points, start.length + json.length);
  const token = toBase64Url(
    await pipeBytes(bytes, new CompressionStream('deflate-raw')),
  );
  if (token.length > budget) return undefined;
  return lost ? { token, loss } : { token };
}

function stateEntry(state: SiteState | undefined): unknown {
  return state === undefined ? undefined : [state.version, state.value];
}

function readEntry(entry: unknown): SiteState | undefined {
  if (!Array.isArray(entry)) return undefined;
  const [version, value] = entry as unknown[];
  return Number.isSafeInteger(version) && (version as number) > 0
    ? { version: version as number, value }
    : undefined;
}

// What the page says of the link is read from the link, so only numbers that
// make a sentence are taken from it.
function readLoss(value: unknown): FigureLinkLoss | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { within, points, pictures } = value as FigureLinkLoss;
  const loss: FigureLinkLoss = {};
  if (isPositive(within)) loss.within = within;
  if (isPositive(points?.kept) && isPositive(points?.of)) {
    loss.points = { kept: points.kept, of: points.of };
  }
  if (isPositive(pictures)) loss.pictures = pictures;
  return Object.keys(loss).length === 0 ? undefined : loss;
}

function isPositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}
