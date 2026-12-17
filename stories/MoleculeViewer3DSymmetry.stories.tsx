import type { Meta, StoryObj } from '@storybook/react-vite';

import benzene from '../src/molecule3d/core/__tests__/data/benzene.xyz?raw';
import { MoleculeViewer3D } from '../src/molecule3d/ui/MoleculeViewer3D.tsx';

const meta = {
  title: 'Molecule3D/Symmetry',
  component: MoleculeViewer3D,
  args: {
    molfile: { format: 'xyz', data: benzene },
    fileName: 'benzene',
    defaultSettings: { showSymmetry: true },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The Symmetry button of the toolbar draws the elements of the point group over the model: rotation axes, mirror planes, the centre of inversion and, on request, the improper axes. The corner names the group and the tolerance it was read at, and opens the molecule on SymmeTry. The options choose the elements and the tolerance.',
      },
    },
  },
  render: (args) => (
    <div style={{ width: 'min(36rem, 90vw)', height: 420, display: 'flex' }}>
      <MoleculeViewer3D {...args} />
    </div>
  ),
} satisfies Meta<typeof MoleculeViewer3D>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Benzene, D6h: a sixfold axis, six twofold axes, seven mirrors, a centre. */
export const Benzene: Story = {};

/** The same benzene, its elements left to the Symmetry button. */
export const Hidden: Story = {
  args: { defaultSettings: {} },
};

/** The elements without their names, and the improper axes added. */
export const ImproperAxes: Story = {
  args: {
    defaultSettings: {
      showSymmetry: true,
      symmetryImproper: true,
      symmetryLabels: false,
    },
  },
};
