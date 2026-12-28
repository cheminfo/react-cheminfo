import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import type { BenchFrameShown } from '../BenchSelectionMarks.tsx';
import { BenchSelectionMarks } from '../BenchSelectionMarks.tsx';
import type { BenchMarquee } from '../pickArea.ts';

const FRAME = { x: 10, y: 20, width: 100, height: 50 };

function draw(frame: BenchFrameShown | null, marquee: BenchMarquee | null) {
  return renderToStaticMarkup(
    <BenchSelectionMarks frame={frame} marquee={marquee} pixel={1} />,
  );
}

function handlesOf(html: string): string[] {
  const handles: string[] = [];
  for (const match of html.matchAll(/data-handle="(?<handle>[a-z]+)"/gu)) {
    handles.push(match.groups?.handle as string);
  }
  return handles;
}

test('nothing is drawn while nothing is selected and nothing is dragged out', () => {
  expect(draw(null, null)).toBe('');
});

test('a frame offers every handle unless its selection says otherwise', () => {
  const html = draw({ frame: FRAME }, null);

  expect(html).toContain('data-testid="selection-frame"');
  expect(handlesOf(html).toSorted()).toStrictEqual(
    ['ne', 'nw', 'rotate', 'se', 'sw'].toSorted(),
  );
  expect(
    handlesOf(
      draw({ frame: FRAME, handles: { scales: true, turns: true } }, null),
    ),
  ).toHaveLength(5);
});

test('a frame whose selection only turns, or only scales, is drawn with the handles it offers', () => {
  expect(
    handlesOf(
      draw({ frame: FRAME, handles: { scales: false, turns: true } }, null),
    ),
  ).toStrictEqual(['rotate']);

  const scaling = draw(
    { frame: FRAME, handles: { scales: true, turns: false } },
    null,
  );

  expect(handlesOf(scaling).toSorted()).toStrictEqual(['ne', 'nw', 'se', 'sw']);
  expect(scaling).toContain('data-testid="selection-frame"');
});

test('a handle being dragged shows where the corners went, without handles', () => {
  const html = draw(
    {
      corners: [
        { x: 0, y: 0 },
        { x: 50, y: 0 },
        { x: 50, y: 50 },
        { x: 0, y: 50 },
      ],
      handles: { scales: false, turns: true },
    },
    null,
  );

  expect(html).toContain('data-testid="selection-frame"');
  expect(handlesOf(html)).toStrictEqual([]);
});

test('a box or a loop being dragged out is drawn, and apart from the frame', () => {
  const box = draw(null, { box: FRAME });
  const loop = draw(null, {
    loop: [
      { x: 0, y: 0 },
      { x: 30, y: 10 },
      { x: 10, y: 40 },
    ],
  });

  expect(box).toContain('data-testid="selection-marquee"');
  expect(loop).toContain('data-testid="selection-marquee"');
  expect(box).not.toBe(loop);
  expect(box).not.toContain('selection-frame');
  expect(draw({ frame: FRAME }, { box: FRAME })).toContain('selection-marquee');
});
