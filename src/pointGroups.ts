/**
 * Molecular point groups: the 53 groups a chemist meets, their operations
 * generated in the standard orientation, the group a set of atoms belongs to at
 * a given tolerance, and the axes, planes and centre a viewer draws for it.
 *
 * Its own door so a page that never asks for symmetry downloads none of it. It
 * loads neither React nor openchemlib nor molstar, so a worker or a Node test
 * imports it as it is.
 */

export * from './pointGroups/core/index.ts';
