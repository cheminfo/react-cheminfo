import { Button } from '@blueprintjs/core';
import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties, ReactElement } from 'react';
import { useRef } from 'react';

import type {
  VirtualTableColumn,
  VirtualTableHandle,
} from '../src/panel/ui/VirtualTable.tsx';
import { VirtualTable } from '../src/panel/ui/VirtualTable.tsx';

import '../styles/chrome.css';

/** How many objects the long tables list. */
const OBJECTS = 1000;

/**
 * What a row is worth before it is drawn: a row of Blueprint's compact table
 * in the family's type, as drawn — so a row brought in from afar lands where
 * it is reckoned to.
 */
const ROW_HEIGHT = 33;

/** The objects found on an image: a number, an area and a roundness each. */
const COLUMNS: VirtualTableColumn[] = [
  { id: 'id', header: 'Object', cell: (row) => row + 1 },
  { id: 'area', header: 'Area (px²)', cell: (row) => 120 + ((row * 37) % 400) },
  {
    id: 'roundness',
    header: 'Roundness',
    cell: (row) => (((row * 13) % 100) / 100).toFixed(2),
  },
];

/**
 * A table holding a thousand objects, with buttons that bring one of them in
 * the way a point picked on a figure brings its row in.
 * @returns The table and its buttons.
 */
function BringingARowInTable(): ReactElement {
  const handle = useRef<VirtualTableHandle>(null);
  return (
    <div style={COLUMN_STYLE}>
      <div style={BUTTONS_STYLE}>
        {[1, 500, OBJECTS].map((object) => (
          <Button
            key={object}
            text={`Object ${object}`}
            onClick={() => handle.current?.reveal(object - 1)}
          />
        ))}
      </div>
      <div style={BOX_STYLE}>
        <VirtualTable
          rows={OBJECTS}
          columns={COLUMNS}
          rowHeight={ROW_HEIGHT}
          handle={handle}
        />
      </div>
    </div>
  );
}

/**
 * The box a table fills, as a panel gives it one.
 * @param Story - The story.
 * @returns The story, in its box.
 */
const boxed: Decorator = (Story) => (
  <div style={BOX_STYLE}>
    <Story />
  </div>
);

const meta = {
  title: 'Panels/VirtualTable',
  component: VirtualTable,
  args: { rows: OBJECTS, columns: COLUMNS, rowHeight: ROW_HEIGHT },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "A long table drawing only the rows in view, under a header that sticks to the top of the box it fills, and bringing a row into view when asked: Blueprint's compact table, its rows measured as they are drawn.",
      },
    },
  },
} satisfies Meta<typeof VirtualTable>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A thousand objects, scrolled under their header. */
export const Default: Story = { decorators: [boxed] };

/** A table listing nothing says so under its header. */
export const Empty: Story = {
  args: { rows: 0, empty: 'No object found on this image.' },
  decorators: [boxed],
};

/** A row asked for comes to the middle of the rows under the header. */
export const BringingARowIn: Story = {
  render: () => <BringingARowInTable />,
};

const BOX_STYLE = {
  height: 320,
  width: 'min(26rem, 92vw)',
  border: '1px solid var(--border)',
  background: 'var(--surface)',
} as const satisfies CSSProperties;

const COLUMN_STYLE = {
  display: 'grid',
  gap: 12,
} as const satisfies CSSProperties;

const BUTTONS_STYLE = {
  display: 'flex',
  gap: 8,
} as const satisfies CSSProperties;
