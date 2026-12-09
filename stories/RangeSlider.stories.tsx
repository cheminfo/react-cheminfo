import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties, ReactElement } from 'react';
import { useState } from 'react';

import { formatSi } from '../src/format/core/siPrefix.ts';
import type { RangeBounds } from '../src/range/core/rangeBounds.ts';
import { OPEN_RANGE } from '../src/range/core/rangeBounds.ts';
import { rangeHistogramCounts } from '../src/range/core/rangeHistogram.ts';
import type { RangeSliderProps } from '../src/range/ui/RangeSlider.tsx';
import { RangeSlider } from '../src/range/ui/RangeSlider.tsx';

function RangeSliderDemo(props: RangeSliderProps): ReactElement {
  const [range, setRange] = useState<RangeBounds>(props.value);
  const [preview, setPreview] = useState<RangeBounds>(props.value);

  return (
    <div style={STACK_STYLE}>
      <RangeSlider
        {...props}
        value={range}
        onPreview={setPreview}
        onChange={(next) => {
          setRange(next);
          setPreview(next);
        }}
      />
      <code style={TEXT_STYLE} data-testid="held">
        {describe(range)}
      </code>
      <code style={TEXT_STYLE} data-testid="preview">
        {describe(preview)}
      </code>
    </div>
  );
}

/**
 * The range as a page would read it, with an open side written as such.
 * @param range - The range.
 * @returns One line of text.
 */
function describe(range: RangeBounds): string {
  return `${range.min ?? 'open'} – ${range.max ?? 'open'}`;
}

function noop(): void {
  // The lines under the slider are what a page would do with the range.
}

/** A skewed spread, the shape a molecular weight has in a compound library. */
const MOLECULAR_WEIGHTS = Array.from({ length: 100 }, (_, index) => {
  const mass = (index + 0.5) * 10;
  return Math.round(1000 * (mass / 350) ** 3 * Math.exp(-3 * (mass / 350)));
});

/** The E12 series: twelve values to a decade, as resistors are stocked. */
const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];

/**
 * The resistances of a parts catalogue, in ohms: the E12 series from 0.1 Ω to
 * 8.2 MΩ, the decades around a kilohm stocked most.
 * @returns One value per part.
 */
function catalogueResistances(): number[] {
  const values: number[] = [];
  for (let decade = -1; decade < 7; decade++) {
    const fromKilohm = decade - 3;
    const stocked =
      1 + Math.round(8 * Math.exp(-(fromKilohm * fromKilohm) / 6));
    for (let index = 0; index < E12.length; index++) {
      const value = Number(
        ((E12[index] as number) * 10 ** decade).toPrecision(2),
      );
      const copies = stocked + (index % 3 === 0 ? 2 : 0);
      for (let copy = 0; copy < copies; copy++) values.push(value);
    }
  }
  return values;
}

const OHMS = [0.1, 1e7] as const;

/**
 * A resistance written with its SI prefix and no unit, which the label
 * carries: `4.7 k`, `100`.
 * @param value - The resistance, in ohms.
 * @returns Its text.
 */
function formatOhms(value: number): string {
  return formatSi(value, '').trim();
}

const meta = {
  title: 'Range/RangeSlider',
  component: RangeSlider,
  args: {
    label: 'Year',
    domain: [1970, 2026],
    value: OPEN_RANGE,
    integer: true,
    onChange: noop,
  },
  argTypes: {
    step: { control: 'number' },
    scale: { control: 'inline-radio', options: ['linear', 'log'] },
    size: { control: 'inline-radio', options: ['regular', 'small'] },
    integer: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Two handles and the two values they stand for. A handle at the end of the track leaves its side open; a click on a value types an exact one.',
      },
    },
  },
  render: (args) => (
    <div style={{ width: 400 }}>
      <RangeSliderDemo {...args} />
    </div>
  ),
} satisfies Meta<typeof RangeSlider>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The year a structure was deposited, both sides open. */
export const Default: Story = {};

/** A molecular weight, over how the library spreads along it. */
export const WithHistogram: Story = {
  args: {
    label: 'Molecular weight',
    unit: 'g/mol',
    domain: [0, 1000],
    value: { min: 150, max: 500 },
    integer: false,
    step: 10,
    histogram: MOLECULAR_WEIGHTS,
  },
};

/** A logP, stepped by tenths. */
export const Decimals: Story = {
  args: {
    label: 'logP',
    domain: [-5, 10],
    value: { min: null, max: 5 },
    integer: false,
    step: 0.1,
  },
};

/**
 * A resistance in a parts catalogue, as a side panel stacks it: eight decades
 * laid in equal lengths, on one line over the histogram the handles ride on.
 */
export const SmallLog: Story = {
  args: {
    label: 'Resistance',
    unit: 'Ω',
    domain: OHMS,
    value: { min: 4700, max: null },
    integer: false,
    scale: 'log',
    size: 'small',
    format: formatOhms,
    histogram: rangeHistogramCounts(catalogueResistances(), OHMS, {
      bins: 40,
      scale: 'log',
    }),
  },
  render: (args) => (
    <div style={{ width: 260 }}>
      <RangeSliderDemo {...args} />
    </div>
  ),
};

/** Statistics that have not arrived: no track, values still typed. */
export const NoTrack: Story = {
  args: { domain: [0, 0] },
};

const STACK_STYLE = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
} as const satisfies CSSProperties;

const TEXT_STYLE = {
  fontSize: 12,
} as const satisfies CSSProperties;
