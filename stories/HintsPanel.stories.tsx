import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties } from 'react';

import type { HintsPlace } from '../src/guide/ui/HintsPanel.tsx';
import { HintsPanel } from '../src/guide/ui/HintsPanel.tsx';

const SIDE: CSSProperties = {
  width: 300,
  height: 480,
  border: '1px solid var(--border)',
};

const EMPTY: HintsPlace = {
  id: 'empty',
  title: 'Empty space',
  rows: [
    { keys: ['Drag'], label: 'Select an area' },
    { keys: ['Wheel'], label: 'Zoom' },
    { keys: ['Right-drag'], label: 'Move the view' },
  ],
  rest: 600,
};

const ATOM: HintsPlace = {
  id: 'atom',
  title: 'An atom',
  rows: [
    { keys: ['C', 'N', 'O'], label: 'Set the element' },
    { keys: ['+', '-'], label: 'Raise or lower the charge' },
    { keys: ['Enter'], label: 'Type a label' },
    { keys: ['Delete'], label: 'Remove it' },
  ],
};

const meta = {
  title: 'Guide/HintsPanel',
  component: HintsPanel,
  decorators: [
    (Story) => (
      <div style={SIDE}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'A side panel of an editor: what acts on what the pointer is on, then how the tool in hand is used. A place is named once the pointer rests on it, and stays named while the pointer comes over to read it.',
      },
    },
  },
} satisfies Meta<typeof HintsPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    place: ATOM,
    initial: ATOM,
    tool: {
      title: 'Single bond',
      keys: ['1'],
      hint: 'Click an atom to add a bond, or drag to aim it.',
      rows: [
        { keys: ['Click'], label: 'Add a bond' },
        { keys: ['Drag'], label: 'Aim it' },
        { keys: ['Shift', 'Drag'], label: 'Any angle' },
      ],
    },
    onOpenHelp: () => undefined,
  },
};

export const PlaceOnly: Story = {
  args: {
    place: null,
    initial: EMPTY,
  },
};
