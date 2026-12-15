import { expect, test } from 'vitest';

import { shortcutRowKeys } from '../shortcutRowKeys.ts';

test('two lines on the same key keep a key each', () => {
  expect(
    shortcutRowKeys([
      { keys: ['Double-click'], label: 'Show the properties of a piece' },
      { keys: ['Double-click'], label: 'Change a caption' },
      { keys: ['R'], label: 'Turn it' },
    ]),
  ).toStrictEqual([
    'Double-click Show the properties of a piece',
    'Double-click Change a caption',
    'R Turn it',
  ]);
});

test('two lines that say the same, or carry no words, still differ', () => {
  expect(
    shortcutRowKeys([
      { keys: ['Click'], label: 'Select it' },
      { keys: ['Click'], label: 'Select it' },
      { keys: ['Drag'], label: null },
      { keys: ['Drag'], label: null },
    ]),
  ).toStrictEqual(['Click Select it', 'Click Select it 1', 'Drag ', 'Drag  3']);
});
