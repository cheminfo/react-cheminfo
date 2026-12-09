import { expect, test } from 'vitest';

import type { CaptionBoxInput } from '../captionBox.ts';
import {
  captionBoxPlacement,
  captionEditorStyles,
  captionTurnOrigin,
  realignedShift,
} from '../captionBox.ts';

const CENTRED: CaptionBoxInput = {
  left: 100,
  top: 50,
  zoom: 2,
  size: 10,
  align: 'center',
  verticalAlign: 'baseline',
  rotation: 0,
  shift: 0,
};

test('the box sits on its anchor by its first baseline, centred', () => {
  expect(captionBoxPlacement(CENTRED)).toStrictEqual({
    left: 100,
    top: 31,
    transform: 'translateX(-50%)',
    transformOrigin: '50% 19px',
  });
  expect(captionBoxPlacement({ ...CENTRED, align: 'right' })).toMatchObject({
    transform: 'translateX(-100%)',
    transformOrigin: '100% 19px',
  });
  expect(captionBoxPlacement({ ...CENTRED, align: 'left' })).toMatchObject({
    transform: 'translateX(0%)',
    transformOrigin: '0% 19px',
  });
});

test('by its top, middle or bottom, the box grows away from the anchor', () => {
  expect(
    captionBoxPlacement({ ...CENTRED, verticalAlign: 'top' }),
  ).toMatchObject({ top: 49, transform: 'translateX(-50%)' });
  expect(
    captionBoxPlacement({ ...CENTRED, verticalAlign: 'middle' }),
  ).toMatchObject({ top: 49, transform: 'translateX(-50%) translateY(-50%)' });
  expect(
    captionBoxPlacement({ ...CENTRED, verticalAlign: 'bottom' }),
  ).toMatchObject({ top: 49, transform: 'translateX(-50%) translateY(-100%)' });
});

test('aligned anew, the anchor moves along the line and the box stays put', () => {
  // A box 80 pixels wide, centred, aligned left: the anchor moves 40 pixels
  // back, which is 20 points at two pixels a point.
  const shift = realignedShift('center', 'left', 80, 2);

  expect(shift).toBe(-20);
  expect(
    captionBoxPlacement({ ...CENTRED, align: 'left', shift }),
  ).toMatchObject({ left: 60, top: 31 });

  // Turned a quarter, the line runs down the screen.
  const turned = captionBoxPlacement({
    ...CENTRED,
    align: 'left',
    shift,
    rotation: 90,
  });

  expect(turned.left).toBeCloseTo(100, 9);
  expect(turned.top).toBeCloseTo(-9, 9);
  expect(realignedShift('left', 'right', 80, 2)).toBe(40);
});

test('a boxed caption is typed in its box, the text left where the drawing sets it', () => {
  const box = {
    fill: '#f0e44280',
    border: '#0072b2',
    borderWidth: 0.5,
    dashed: true as const,
    radius: 2,
    padding: { top: 1, right: 4, bottom: 1, left: 2 },
  };

  // At 2 px a point: the padding, then a 1 px border.
  const styles = captionEditorStyles({ ...CENTRED, box, lineWidth: 0.6 });

  expect(styles.box).toStrictEqual({
    background: '#f0e44280',
    border: '1px dashed #0072b2',
    borderRadius: 4,
    padding: '2px 8px 2px 4px',
    margin: '-3px -9px -3px -5px',
    outline: '1px solid var(--accent)',
    outlineOffset: 2,
  });
  // The toolbar stands clear of the box, as far as it reaches.
  expect(styles.frame).toStrictEqual({
    left: 100,
    top: 31,
    transform: 'translateX(-50%)',
    width: undefined,
    '--zoom': '2px',
    '--caption-box-top': '3px',
    '--caption-box-bottom': '3px',
  });
  // A background alone has no border, and the padding follows the size.
  expect(
    captionEditorStyles({ ...CENTRED, box: { fill: '#ffffff' }, lineWidth: 1 })
      .box.margin,
  ).toBe('-3px -6px -3px -6px');
  // With no box, the text is typed in a plain one.
  expect(captionEditorStyles({ ...CENTRED, lineWidth: 1 })).toStrictEqual({
    frame: {
      left: 100,
      top: 31,
      transform: 'translateX(-50%)',
      width: undefined,
      '--zoom': '2px',
    },
    box: {},
  });
});

test('a boxed caption turns about its anchor, inside its box', () => {
  const inset = { top: 3, right: 9, bottom: 3, left: 5 };

  expect(captionTurnOrigin('left', 20)).toBe('0% 19px');
  expect(captionTurnOrigin('left', 20, inset)).toBe('calc(0% + 5px) 22px');
  expect(captionTurnOrigin('right', 20, inset)).toBe('calc(100% + -9px) 22px');
  expect(captionTurnOrigin('center', 20, inset)).toBe('calc(50% + -2px) 22px');
  expect(
    captionTurnOrigin('center', 20, { top: 3, right: 6, bottom: 3, left: 6 }),
  ).toBe('50% 22px');
  expect(
    captionBoxPlacement({ ...CENTRED, align: 'left', inset }),
  ).toMatchObject({ transformOrigin: 'calc(0% + 5px) 22px' });

  // The text turns with the caption; the frame, carrying the toolbar, does not.
  const turned = captionEditorStyles({
    ...CENTRED,
    align: 'left',
    rotation: 90,
    box: {
      fill: '#ffffff',
      padding: { top: 1, right: 4, bottom: 1, left: 2.5 },
    },
    lineWidth: 1,
  });

  expect(turned.box).toMatchObject({
    transform: 'rotate(90deg)',
    transformOrigin: 'calc(0% + 5px) 21px',
  });
  expect(turned.frame.transform).toBe('translateX(0%)');
});
