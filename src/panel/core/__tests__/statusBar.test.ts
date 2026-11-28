import { expect, test } from 'vitest';

import {
  statusBarWrapStyle,
  statusCutStyle,
  statusRoomLeftStyle,
  statusRowStyle,
  statusSlotStyle,
  statusWholeStyle,
} from '../../../core.ts';

test('an item of the status bar is cut with an ellipsis rather than pushed off', () => {
  expect(statusCutStyle).toStrictEqual({
    display: 'block',
    alignItems: 'center',
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flexShrink: 1,
  });
});

test('a muted item takes only the room the bar has left, down to an ellipsis', () => {
  expect(statusRoomLeftStyle).toStrictEqual({
    display: 'block',
    alignItems: 'center',
    opacity: 0.6,
    minWidth: '1.2em',
    maxWidth: 'max-content',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
  });
});

test('a strip that cuts nothing takes more rows, its items whole, the pointer’s place held and a tool’s words on a row of their own', () => {
  expect({
    bar: [statusBarWrapStyle.flexWrap, statusBarWrapStyle.rowGap],
    whole: statusWholeStyle,
    slot: statusSlotStyle,
    row: statusRowStyle,
  }).toStrictEqual({
    bar: ['wrap', 2],
    whole: { display: 'inline-flex', alignItems: 'center', flexShrink: 0 },
    slot: {
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      flex: '1 1 14em',
      minWidth: '14em',
      maxWidth: 'max-content',
      overflow: 'hidden',
      whiteSpace: 'nowrap',
    },
    row: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: 16,
      flexBasis: '100%',
      minWidth: 0,
      whiteSpace: 'normal',
    },
  });
});
