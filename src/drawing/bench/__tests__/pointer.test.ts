// @vitest-environment jsdom
import { expect, test } from 'vitest';

import type { TargetUnderOptions } from '../pointer.ts';
import { boxPoint, canvasPoint, placeAt, targetUnder } from '../pointer.ts';
import type { Piece } from '../types.ts';

import { benchOfBlocks } from './benchCells.ts';

type Kind = 'block';

function seenThrough(matrix: {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}): SVGSVGElement {
  const surface = {
    getScreenCTM: () => ({
      ...matrix,
      inverse: () => ({
        a: 1 / matrix.a,
        b: 0,
        c: 0,
        d: 1 / matrix.d,
        e: -matrix.e / matrix.a,
        f: -matrix.f / matrix.d,
      }),
    }),
    parentElement: { getBoundingClientRect: () => ({ left: 5, top: 7 }) },
  };
  return surface as unknown as SVGSVGElement;
}

const placeOf = (piece: Piece<Kind>) => `${piece.kind}!`;

test('the pointer is on a piece of its kind, a caption, empty space, a piece gone, or off the bench', () => {
  const bench = benchOfBlocks(1);

  expect(placeAt(bench, { kind: 'piece', id: 'block1' }, placeOf)).toBe(
    'block!',
  );
  expect(placeAt(bench, { kind: 'piece', id: 'block9' }, placeOf)).toBe(
    'empty',
  );
  expect(placeAt(bench, { kind: 'caption' }, placeOf)).toBe('caption');
  expect(placeAt(bench, { kind: 'bench' }, placeOf)).toBe('empty');
  expect(placeAt(bench, null, placeOf)).toBeNull();
});

test('a point of the screen is a point of the canvas, whatever the zoom', () => {
  const svg = seenThrough({ a: 2, b: 0, c: 0, d: 2, e: 10, f: 20 });

  expect(canvasPoint(svg, 50, 60)).toStrictEqual({ x: 20, y: 20 });
  expect(
    canvasPoint(
      { getScreenCTM: () => null } as unknown as SVGSVGElement,
      50,
      60,
    ),
  ).toStrictEqual({ x: 50, y: 60 });
});

test('a point of the canvas is placed in the box the canvas is drawn in', () => {
  const svg = seenThrough({ a: 2, b: 0, c: 0, d: 2, e: 10, f: 20 });

  expect(boxPoint(svg, { x: 3, y: 4 })).toStrictEqual({
    left: 11,
    top: 21,
    zoom: 2,
  });
  expect(
    boxPoint({ getScreenCTM: () => null } as unknown as SVGSVGElement, {
      x: 3,
      y: 4,
    }),
  ).toStrictEqual({ left: 3, top: 4, zoom: 1 });
});

test('the drawing marks a piece, a caption or the bench under the pointer, and nothing over a card', () => {
  document.body.innerHTML = `
    <div class="bench-frame">
      <svg>
        <g data-testid="piece" data-id="lens1"><circle id="lens" /></g>
        <g data-testid="piece"><circle id="nameless" /></g>
        <g data-testid="caption"><text id="words">Focus</text></g>
        <g data-testid="text-box"><text id="note">Note</text></g>
        <rect id="paper" />
      </svg>
    </div>
    <div class="empty-guide"><button id="start">Start</button></div>
    <div class="card"><button id="card">Card</button></div>`;
  const at = (id: string, options?: TargetUnderOptions) =>
    targetUnder(document.querySelector(`#${id}`), options);

  expect(at('lens')).toStrictEqual({ kind: 'piece', id: 'lens1' });
  expect(at('nameless')).toBeNull();
  expect(at('words')).toStrictEqual({ kind: 'caption' });
  expect(at('note')).toStrictEqual({ kind: 'bench' });
  expect(at('note', { captionTestId: 'text-box' })).toStrictEqual({
    kind: 'caption',
  });
  expect(at('paper')).toStrictEqual({ kind: 'bench' });
  expect(at('start')).toStrictEqual({ kind: 'bench' });
  expect(at('card')).toBeNull();
  expect(targetUnder(null)).toBeNull();
});

test('a front of a piece and the end of a cable name their piece when the drawing says so', () => {
  document.body.innerHTML = `
    <div class="bench-frame">
      <svg>
        <g data-testid="piece" data-id="beaker1"><rect id="beaker" /></g>
        <g data-front="beaker1"><rect id="front" /></g>
        <g data-cable="cable1"><circle id="end" /></g>
      </svg>
    </div>`;
  const marks = { pieceMarks: ['front', 'cable'] };
  const at = (id: string, options?: TargetUnderOptions) =>
    targetUnder(document.querySelector(`#${id}`), options);

  expect(at('beaker', marks)).toStrictEqual({ kind: 'piece', id: 'beaker1' });
  expect(at('front', marks)).toStrictEqual({ kind: 'piece', id: 'beaker1' });
  expect(at('end', marks)).toStrictEqual({ kind: 'piece', id: 'cable1' });
  expect(at('front')).toStrictEqual({ kind: 'bench' });
  expect(at('end')).toStrictEqual({ kind: 'bench' });
});
