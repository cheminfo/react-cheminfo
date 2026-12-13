/**
 * The shape menu: a search box over every entry a site offers — the drawing
 * tools and the shapes of the catalogue — then a section of tiles for each
 * kind. A tile is a palette entry of the family: a click takes it in hand, a
 * double click, Enter or Space adds one at once, and a drag places one.
 */

import { Button } from '@blueprintjs/core';
import type { KeyboardEvent, ReactElement } from 'react';
import { useId, useRef, useState } from 'react';

import { CHROME_CATALOG } from '../../i18n/core/chromeCatalog.ts';
import { catalogTranslate } from '../../i18n/core/index.ts';
import { useChromeT } from '../../i18n/ui/useT.ts';
import { filterNeedle } from '../../panel/core/textFilter.ts';
import { CommandTooltip } from '../../panel/ui/CommandTooltip.tsx';
import { FilterInput } from '../../panel/ui/FilterInput.tsx';
import type { PaletteDragProps } from '../core/paletteGesture.ts';
import { paletteClick } from '../core/paletteGesture.ts';
import type { ShapePickerId } from '../core/shapeCatalog.ts';

import { Hint, HintGroup } from './HintGroup.tsx';
import { ShapeGlyph } from './ShapeGlyph.tsx';
import { SHAPE_SECTION_KEYS, shapePickerName } from './shapeNames.ts';
import { pickerFocusMove, pickerRows } from './shapePickerKeys.ts';
import { shapeSectionsMatching, shapeWords } from './shapePickerSearch.ts';

/** How large a tile's picture is drawn, in pixels. */
const TILE_GLYPH = 24;

/** The keys that move the focus between tiles. */
const MOVE_KEYS: ReadonlySet<string> = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
]);

/** Props of {@link ShapePicker}. */
export interface ShapePickerProps {
  /**
   * The entry in hand, drawn pressed.
   * @default undefined — none is pressed
   */
  current?: ShapePickerId;
  /**
   * Called with what a click on a tile asks: `'take'` on a single click,
   * `'add'` on a double click, Enter or Space, and Enter in the search box
   * on the first match.
   */
  onPick: (id: ShapePickerId, how: 'take' | 'add') => void;
  /**
   * What makes a tile draggable onto the site's canvas.
   * @default undefined — no tile is draggable
   */
  dragProps?: (id: ShapePickerId) => PaletteDragProps | undefined;
  /**
   * The key a site gives an entry, as `event.key`, shown in its tooltip.
   * @default {} — no keys
   */
  keys?: Readonly<Partial<Record<ShapePickerId, string>>>;
  /**
   * Entries the site does not offer.
   * @default [] — all of them
   */
  omit?: readonly ShapePickerId[];
}

/**
 * The shape menu, every section shown at once: a search hides the tiles that
 * do not match it, and the arrows move between the tiles on show.
 * @param props - See {@link ShapePickerProps}.
 * @returns The menu.
 */
export function ShapePicker(props: ShapePickerProps): ReactElement {
  const { current, onPick, dragProps, keys, omit } = props;
  const t = useChromeT();
  const [search, setSearch] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const words = shapeWords(t, catalogTranslate(CHROME_CATALOG, 'en'));
  const sections = shapeSectionsMatching(filterNeedle(search), words, omit);
  const rows = pickerRows(sections);

  function focusTile(id: ShapePickerId | undefined): void {
    if (id === undefined) return;
    root.current
      ?.querySelector<HTMLElement>(`[data-shape="${CSS.escape(id)}"]`)
      ?.focus();
  }

  function onSearchKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    focusTile(rows[0]?.[0]);
  }

  function onTilesKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (!MOVE_KEYS.has(event.key)) return;
    const tile =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>('[data-shape]')
        : null;
    const from = tile?.dataset.shape;
    if (from === undefined) return;
    event.preventDefault();
    const next = pickerFocusMove(rows, from, event.key);
    if (next !== undefined) {
      focusTile(next);
    } else if (event.key === 'ArrowUp') {
      // Up from the first row goes back to the search box above it.
      root.current?.querySelector('input')?.focus();
    }
  }

  return (
    <div ref={root} className="shape-picker">
      <div className="shape-picker__search" onKeyDown={onSearchKeyDown}>
        <FilterInput
          value={search}
          onValueChange={setSearch}
          placeholder={t('editor.shapes.search')}
          autoFocus
          onEnter={() => {
            const first = rows[0]?.[0];
            if (first !== undefined) onPick(first, 'add');
          }}
        />
      </div>
      {sections.length === 0 ? (
        <p className="shape-picker__empty">
          {t('editor.shapes.noMatch', { query: search.trim() })}
        </p>
      ) : (
        <HintGroup placement="right-start">
          <div className="shape-picker__sections" onKeyDown={onTilesKeyDown}>
            {sections.map((section) => (
              <div
                key={section.id}
                className="shape-picker__section"
                role="group"
                aria-labelledby={`${headingId}-${section.id}`}
              >
                <h3
                  id={`${headingId}-${section.id}`}
                  className="shape-picker__heading"
                >
                  {t(SHAPE_SECTION_KEYS[section.id])}
                </h3>
                <div className="shape-picker__grid">
                  {section.entries.map((id) => (
                    <ShapeTile
                      key={id}
                      id={id}
                      name={shapePickerName(t, id)}
                      shortcut={keys?.[id]}
                      pressed={current === id}
                      onPick={onPick}
                      drag={dragProps?.(id)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </HintGroup>
      )}
    </div>
  );
}

interface ShapeTileProps {
  id: ShapePickerId;
  name: string;
  shortcut: string | undefined;
  pressed: boolean;
  onPick: ShapePickerProps['onPick'];
  drag: PaletteDragProps | undefined;
}

function ShapeTile(props: ShapeTileProps): ReactElement {
  const { id, name, shortcut, pressed, onPick, drag } = props;
  const entry =
    shortcut === undefined
      ? { title: name }
      : { title: name, shortcut: { keys: [shortcut] } };
  return (
    <Hint content={<CommandTooltip entry={entry} />}>
      <Button
        className="shape-picker__tile"
        variant="minimal"
        icon={<ShapeGlyph id={id} size={TILE_GLYPH} />}
        aria-label={name}
        aria-pressed={pressed}
        active={pressed}
        data-shape={id}
        onClick={(event) => {
          onPick(id, paletteClick(event));
        }}
        {...drag}
      />
    </Hint>
  );
}
