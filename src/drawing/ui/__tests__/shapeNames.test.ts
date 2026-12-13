import { expect, test } from 'vitest';

import { CHROME_CATALOG } from '../../../i18n/core/chromeCatalog.ts';
import { catalogTranslate } from '../../../i18n/core/index.ts';
import { SHAPES, SHAPE_IDS, SHAPE_SECTIONS } from '../../core/shapeCatalog.ts';
import {
  PARAM_LABEL_KEYS,
  SHAPE_KEYWORD_KEYS,
  SHAPE_NAME_KEYS,
  SHAPE_SECTION_KEYS,
  shapeParamLabel,
  shapePickerName,
} from '../shapeNames.ts';

const ENGLISH = catalogTranslate(CHROME_CATALOG, 'en');

test('every entry of the menu is named and found by its own keys', () => {
  const astray: string[] = [];
  let entries = 0;
  for (const section of SHAPE_SECTIONS) {
    if (
      SHAPE_SECTION_KEYS[section.id] !== `editor.shapes.section.${section.id}`
    ) {
      astray.push(section.id);
    }
    for (const id of section.entries) {
      entries++;
      if (SHAPE_NAME_KEYS[id] !== `editor.shape.${id}.name`) astray.push(id);
      if (SHAPE_KEYWORD_KEYS[id] !== `editor.shape.${id}.keywords`) {
        astray.push(`${id} keywords`);
      }
    }
  }

  expect(astray).toStrictEqual([]);
  expect(entries).toBe(26);
  expect(Object.keys(SHAPE_NAME_KEYS)).toHaveLength(26);
  expect(Object.keys(SHAPE_KEYWORD_KEYS)).toHaveLength(26);
});

test('the drawing tools keep the names their palette entries have', () => {
  const names: string[] = [];
  for (const section of SHAPE_SECTIONS) {
    for (const id of section.entries) names.push(shapePickerName(ENGLISH, id));
  }

  expect(names).toStrictEqual([
    'Line',
    'Polyline',
    'Curve',
    'Polygon',
    'Rectangle',
    'Rounded rectangle',
    'Ellipse',
    'Circle',
    'Triangle',
    'Right triangle',
    'Diamond',
    'Parallelogram',
    'Trapezoid',
    'Regular polygon',
    'Star',
    'Plus',
    'Donut',
    'Cylinder',
    'Cube',
    'Block arrow',
    'Double block arrow',
    'Chevron',
    'Pentagon arrow',
    'Rectangle callout',
    'Rounded callout',
    'Oval callout',
  ]);
});

test('every value a shape is made of has a label of its own', () => {
  const names = new Set<string>();
  for (const id of SHAPE_IDS) {
    for (const param of SHAPES[id].params) names.add(param.name);
  }
  const astray: string[] = [];
  for (const [name, key] of Object.entries(PARAM_LABEL_KEYS)) {
    if (key !== `editor.shapeParam.${name}`) astray.push(name);
  }

  expect([...names].toSorted()).toStrictEqual(
    Object.keys(PARAM_LABEL_KEYS).toSorted(),
  );
  expect(names.size).toBe(15);
  expect(astray).toStrictEqual([]);
  expect(shapeParamLabel(ENGLISH, 'inner')).toBe('Inner radius');
  expect(shapeParamLabel(ENGLISH, 'tipX')).toBe('Tail, across');
  // A value with no label of its own is shown by its name.
  expect(shapeParamLabel(ENGLISH, 'twist')).toBe('twist');
});

test('the menu speaks the language of the page', async () => {
  await CHROME_CATALOG.load('fr');
  await CHROME_CATALOG.load('de');
  const french = catalogTranslate(CHROME_CATALOG, 'fr');
  const german = catalogTranslate(CHROME_CATALOG, 'de');

  expect(shapePickerName(french, 'star')).toBe('Étoile');
  expect(shapeParamLabel(french, 'points')).toBe('Branches');
  expect(french('editor.shapes.noMatch', { query: 'zzz' })).toBe(
    'Aucune forme ne correspond à « zzz ».',
  );
  expect(shapePickerName(german, 'block-arrow')).toBe('Blockpfeil');
  expect(german('editor.shapes.noMatch', { query: 'zzz' })).toBe(
    'Keine Form passt zu „zzz“.',
  );
});
