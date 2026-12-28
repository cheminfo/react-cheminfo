import { expect, test } from 'vitest';

import type { BenchTool, BenchToolId } from '../tools.ts';
import {
  gestureRows,
  isPickTool,
  toolCap,
  toolLabel,
  toolOfKey,
} from '../tools.ts';

const TOOLS: Record<BenchToolId, BenchTool> = {
  select: {
    title: 'Select',
    description: 'Pick pieces up.',
    key: 'escape',
    keyLabel: 'Esc',
  },
  lasso: { title: 'Lasso', description: 'Draw a loop.', key: 'l' },
  erase: { title: 'Erase', description: 'Take away.', key: 'e' },
  text: { title: 'Text', description: 'Write a caption.', key: 't' },
};

test('a key takes a tool, and a key no tool answers takes none', () => {
  expect(toolOfKey(TOOLS, 'l')).toBe('lasso');
  expect(toolOfKey(TOOLS, 'escape')).toBe('select');
  expect(toolOfKey(TOOLS, 'q')).toBeUndefined();
});

test('a tool is named with its key, as written when it is not the key itself', () => {
  expect(toolLabel(TOOLS, 'text')).toBe('Text (t)');
  expect(toolLabel(TOOLS, 'select')).toBe('Select (Esc)');
  expect(toolCap(TOOLS, 'text')).toBe('T');
  expect(toolCap(TOOLS, 'select')).toBe('Esc');
});

test('only Select, Lasso and Erase pick items up, whatever tools a bench adds', () => {
  expect([
    isPickTool('select'),
    isPickTool('lasso'),
    isPickTool('erase'),
    isPickTool('text'),
    isPickTool('wire'),
  ]).toStrictEqual([true, true, true, false, false]);
});

test('gestures that share their keys are said on one row, one after the other', () => {
  expect(
    gestureRows([
      { title: 'Drag a box', shortcuts: ['drag'] },
      { title: 'Add to the selection', shortcuts: ['⇧', 'click'] },
      { title: 'Add a box', shortcuts: ['⇧', 'click'] },
      { title: 'Over a caption', shortcuts: ['click'] },
      { title: 'CMD clicks too', shortcuts: ['click'] },
    ]),
  ).toStrictEqual([
    { keys: ['drag'], label: 'Drag a box' },
    { keys: ['⇧', 'click'], label: 'Add to the selection; add a box' },
    { keys: ['click'], label: 'Over a caption; CMD clicks too' },
  ]);
  expect(gestureRows()).toStrictEqual([]);
});
