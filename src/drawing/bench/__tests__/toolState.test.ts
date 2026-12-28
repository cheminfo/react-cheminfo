import type { PointerEvent } from 'react';
import { expect, test } from 'vitest';

import type { ScreenMatrix } from '../../../chart/core/svgPoint.ts';
import type { DrawingStyle } from '../../render/style.ts';
import { EMPTY_BENCH } from '../bench.ts';
import { captionsOf } from '../captions.ts';
import type { BenchTyping } from '../history.ts';
import { createBenchHistory } from '../history.ts';
import { createBenchTools } from '../toolState.ts';
import type { BenchToolId, PickTool } from '../tools.ts';
import type { Bench } from '../types.ts';

import { SIGNALS, cell } from './benchCells.ts';

type Kind = 'block';

const ARIAL = 'Arial, Helvetica, sans-serif';
const TIMES = "'Times New Roman', Times, serif";

const STYLE: DrawingStyle = {
  bondLength: 30,
  lineWidth: 1.4,
  fontFamily: ARIAL,
  captionSize: 15,
  captionFamily: ARIAL,
  color: '#000000',
};

// A press at a point of a bench drawn at one pixel per point.
function pressAt(x: number, y: number): PointerEvent<SVGSVGElement> {
  const matrix: ScreenMatrix = {
    a: 1,
    b: 0,
    c: 0,
    d: 1,
    e: 0,
    f: 0,
    inverse: () => matrix,
  };
  return {
    button: 0,
    clientX: x,
    clientY: y,
    currentTarget: { getScreenCTM: () => matrix },
    preventDefault: () => undefined,
  } as unknown as PointerEvent<SVGSVGElement>;
}

function start() {
  const bench = cell<Bench<Kind>>(EMPTY_BENCH);
  const tool = cell<BenchToolId>('select');
  const typing = cell<BenchTyping | null>(null);
  const selection = cell<readonly string[]>([]);
  const taken = cell<string | null>(null);
  const calls: string[] = [];
  const history = createBenchHistory<Kind>({
    bench,
    steps: cell(0),
    selection,
    typing,
    signals: SIGNALS,
  });
  const tools = createBenchTools<Kind>({
    bench,
    tool,
    typing,
    selection,
    taken,
    commit: history.commit,
    pickArea: (_event, picking: PickTool) => calls.push(`pick:${picking}`),
    releaseHand: () => calls.push('release'),
    captionStyle: STYLE,
    signals: SIGNALS,
    holdView: () => calls.push('hold'),
  });
  return { bench, tool, typing, selection, taken, calls, history, tools };
}

function type(
  tools: ReturnType<typeof start>['tools'],
  text: string,
  family = ARIAL,
): void {
  tools.keepTyped({ text, align: 'center', family, chemical: false });
  tools.stopTyping();
}

test('a tool is taken in hand, and chosen from the palette it puts back the kind taken', () => {
  const { tool, calls, tools } = start();

  tools.setTool('lasso');

  expect([tool.value, calls]).toStrictEqual(['lasso', []]);

  tools.chooseTool('text');

  expect([tool.value, calls]).toStrictEqual(['text', ['release']]);
});

test('the text tool opens a caption where the bench is pressed; the picking tools hand the press to the drag', () => {
  const { typing, selection, tool, calls, tools } = start();
  selection.value = ['block1'];

  tools.pressPage(pressAt(40, 30));
  tool.value = 'erase';
  tools.pressPage(pressAt(40, 30));

  expect(calls).toStrictEqual(['pick:select', 'pick:erase']);
  expect(typing.value).toBeNull();

  tool.value = 'text';
  tools.pressPage(pressAt(40, 30));

  expect(typing.value).toStrictEqual({ at: { x: 40, y: 30 } });
  expect(calls).toStrictEqual(['pick:select', 'pick:erase', 'hold']);

  // A press while a caption is typed only ends it.
  tools.pressPage(pressAt(90, 90));

  expect(typing.value).toStrictEqual({ at: { x: 40, y: 30 } });
});

test('only the main button presses the bench', () => {
  const { tool, typing, calls, tools } = start();
  tool.value = 'text';

  tools.pressPage({ ...pressAt(40, 30), button: 2 });

  expect(typing.value).toBeNull();
  expect(calls).toStrictEqual([]);
});

test('a caption typed at a point is written there, selected, and Undo takes it away', () => {
  const { bench, selection, history, tools } = start();

  tools.startTyping({ at: { x: 100, y: 50 } });
  type(tools, 'Focus');

  expect(captionsOf(bench.value)).toStrictEqual([
    { type: 'text', id: 't1', x: 100, y: 50, text: 'Focus', chemical: false },
  ]);
  expect(selection.value).toStrictEqual(['t1']);

  history.undo();

  expect(bench.value).toStrictEqual({ pieces: [] });
  expect(selection.value).toStrictEqual([]);
});

test('a caption kept unchanged is no step; new words and a font are one, and no words take it away', () => {
  const { bench, history, tools } = start();
  tools.startTyping({ at: { x: 10, y: 10 } });
  type(tools, 'A');
  const written = bench.value;

  tools.startTyping({ id: 't1' });
  type(tools, 'A');

  expect(bench.value).toBe(written);

  tools.startTyping({ id: 't1' });
  type(tools, 'B', TIMES);

  expect(captionsOf(bench.value)).toStrictEqual([
    {
      type: 'text',
      id: 't1',
      x: 10,
      y: 10,
      text: 'B',
      chemical: false,
      family: TIMES,
    },
  ]);

  history.undo();

  expect(bench.value).toBe(written);

  tools.startTyping({ id: 't1' });
  type(tools, '');

  expect(bench.value).toStrictEqual({ pieces: [] });
});

test('a caption is opened on a double click only while no other is typed and no piece is in hand', () => {
  const { typing, taken, selection, tools } = start();
  tools.startTyping({ at: { x: 0, y: 0 } });
  tools.openCaption('t1');

  expect(typing.value).toStrictEqual({ at: { x: 0, y: 0 } });

  tools.stopTyping();
  taken.value = 'block';
  tools.openCaption('t1');

  expect(typing.value).toBeNull();

  taken.value = null;
  tools.openCaption('t1');

  expect(typing.value).toStrictEqual({ id: 't1' });
  expect(selection.value).toStrictEqual(['t1']);
});

test('nothing typed is kept when no caption is open', () => {
  const { bench, tools } = start();

  expect(
    tools.keepTyped({
      text: 'Lost',
      align: 'center',
      family: ARIAL,
      chemical: false,
    }),
  ).toBe(true);
  expect(bench.value).toBe(EMPTY_BENCH);
});

test('a caption realigned keeps its place on the bench', () => {
  const { bench, tools } = start();
  tools.startTyping({ at: { x: 100, y: 50 } });
  type(tools, 'Focus');

  tools.startTyping({ id: 't1' });
  tools.keepTyped({
    text: 'Focus',
    align: 'left',
    family: ARIAL,
    chemical: false,
  });

  const [caption] = captionsOf(bench.value);

  expect(caption?.align).toBe('left');
  expect(caption?.x).toBeLessThan(100);
  expect(caption?.y).toBe(50);
});
