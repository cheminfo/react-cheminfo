import { expect, test, vi } from 'vitest';

// A worker or a Node batch assigning point groups imports this door and nothing
// else: it must not need React, OpenChemLib or molstar to load.
vi.mock('openchemlib', () => {
  throw new Error('react-cheminfo/point-groups reached openchemlib');
});
vi.mock('react', () => {
  throw new Error('react-cheminfo/point-groups reached react');
});
vi.mock('molstar', () => {
  throw new Error('react-cheminfo/point-groups reached molstar');
});

test('the point-groups door loads neither React, nor OpenChemLib, nor molstar', async () => {
  const pointGroups = await import('../../pointGroups.ts');

  expect(typeof pointGroups.detectPointGroup).toBe('function');
  expect(pointGroups.POINT_GROUPS).toHaveLength(53);
  expect(pointGroups.operationsOf('C2v')).toHaveLength(4);
});
