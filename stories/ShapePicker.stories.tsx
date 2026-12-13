import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties, ReactElement } from 'react';
import { useState } from 'react';

import type { ShapePickerId } from '../src/drawing/core/shapeCatalog.ts';
import { ShapePicker } from '../src/drawing/ui/ShapePicker.tsx';
import { TOKEN } from '../src/tokens/core/familyTokens.ts';

/** What the demo is given. */
interface ShapePickerDemoProps {
  /**
   * The entry in hand when the story opens.
   * @default undefined — none
   */
  initial?: ShapePickerId;
  /**
   * The keys a site gives some entries.
   * @default undefined — no keys
   */
  keys?: Readonly<Partial<Record<ShapePickerId, string>>>;
}

/**
 * The shape menu as a palette popover holds it, with what the last click
 * asked for written under it: a click takes an entry in hand, a double
 * click or Enter adds one at once.
 * @param props - See {@link ShapePickerDemoProps}.
 * @returns The menu, and the last pick.
 */
function ShapePickerDemo(props: ShapePickerDemoProps): ReactElement {
  const { initial, keys } = props;
  const [current, setCurrent] = useState(initial);
  const [picked, setPicked] = useState('');
  return (
    <div style={STACK_STYLE}>
      <div style={FRAME_STYLE}>
        <ShapePicker
          current={current}
          keys={keys}
          onPick={(id, how) => {
            setCurrent(id);
            setPicked(`${how} ${id}`);
          }}
        />
      </div>
      <code style={PICKED_STYLE} data-testid="picked">
        {picked}
      </code>
    </div>
  );
}

const meta = {
  title: 'Drawing/ShapePicker',
  component: ShapePickerDemo,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The shape menu: a search over the drawing tools and the shapes of the catalogue, in four sections of tiles.',
      },
    },
  },
} satisfies Meta<typeof ShapePickerDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Nothing in hand: every tile at rest, the search box taking the caret. */
export const Default: Story = {};

/** The star in hand, and the keys a site gives its rectangle and ellipse. */
export const InHand: Story = {
  args: { initial: 'star', keys: { rectangle: 'r', ellipse: 'o' } },
};

const STACK_STYLE = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 8,
} as const satisfies CSSProperties;

const FRAME_STYLE = {
  border: `1px solid ${TOKEN.border}`,
  borderRadius: TOKEN.radius,
  background: TOKEN.surface,
} as const satisfies CSSProperties;

const PICKED_STYLE = { fontSize: 12, minHeight: 18 } as const;
