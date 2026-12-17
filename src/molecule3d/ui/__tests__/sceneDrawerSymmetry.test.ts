/**
 * What the scene drawer asks of the viewer when the symmetry elements change:
 * a change of them alone restyles them over the model it leaves in place, and
 * a new molecule draws them after the model and before the camera is framed.
 */

import { expect, test } from 'vitest';

import type { Molecule3DFile } from '../../core/file.ts';
import type { Molecule3DSettings } from '../../core/settings.ts';
import { DEFAULT_MOLECULE_3D_SETTINGS } from '../../core/settings.ts';
import type { SceneRequest } from '../sceneDrawer.ts';

import { drawnStandIn, standIn } from './sceneStandIn.ts';

const WATER: Molecule3DFile = { format: 'mol', data: 'water' };
const AMMONIA: Molecule3DFile = { format: 'mol', data: 'ammonia' };

test('a new molecule with its symmetry shown draws it after the model, framed around both', async () => {
  const { drawer, calls } = standIn();

  await drawer.draw(scene({ showSymmetry: true }));

  expect(calls).toStrictEqual([
    'model water ball-and-stick',
    'symmetry at 0.1 with names',
    'measurements none',
    'frame',
  ]);
});

test('showing, restyling and hiding the symmetry leaves the model alone', async () => {
  const { drawer, calls } = await drawnStandIn(scene());

  await drawer.draw(scene({ showSymmetry: true }));
  await drawer.draw(scene({ showSymmetry: true, symmetryTolerance: 0.25 }));
  await drawer.draw(
    scene({
      showSymmetry: true,
      symmetryTolerance: 0.25,
      symmetryLabels: false,
    }),
  );
  await drawer.draw(scene({ showSymmetry: false, symmetryTolerance: 0.25 }));

  expect(calls).toStrictEqual([
    'symmetry at 0.1 with names',
    'symmetry at 0.25 with names',
    'symmetry at 0.25',
    'no symmetry',
  ]);
});

test('a change of the model and of the symmetry together draws the scene again', async () => {
  const { drawer, calls } = await drawnStandIn(scene());

  await drawer.draw(scene({ showSymmetry: true, representation: 'stick' }));

  expect(calls).toStrictEqual([
    'model water stick',
    'symmetry at 0.1 with names',
    'measurements none',
  ]);
});

test('another molecule with the symmetry shown is searched again', async () => {
  const { drawer, calls } = await drawnStandIn(scene({ showSymmetry: true }));

  await drawer.draw({ ...scene({ showSymmetry: true }), molfile: AMMONIA });

  expect(calls).toStrictEqual([
    'model ammonia ball-and-stick',
    'symmetry at 0.1 with names',
    'measurements none',
    'frame',
  ]);
});

/**
 * A request for water, with the settings given over the defaults.
 * @param settings - What differs from the defaults.
 * @returns The request.
 */
function scene(settings: Partial<Molecule3DSettings> = {}): SceneRequest {
  return {
    molfile: WATER,
    settings: { ...DEFAULT_MOLECULE_3D_SETTINGS, ...settings },
    measurements: [],
    frameNewMolecule: 'keep',
  };
}
