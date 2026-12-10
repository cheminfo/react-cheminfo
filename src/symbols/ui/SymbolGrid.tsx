import { Button } from '@blueprintjs/core';
import type { MouseEvent, ReactElement } from 'react';

import type { ChromeKey } from '../../i18n/core/chromeCatalog.ts';
import { useChromeT } from '../../i18n/ui/useT.ts';
import type { SymbolGroup } from '../core/symbols.ts';
import { SYMBOL_GROUPS } from '../core/symbols.ts';

/** What a symbol palette is given. */
export interface SymbolGridProps {
  /** Type a character where the caret is. */
  onPick: (symbol: string) => void;
}

const GROUP_KEYS: Readonly<Record<SymbolGroup['id'], ChromeKey>> = {
  greek: 'symbols.group.greek',
  greekCapitals: 'symbols.group.greekCapitals',
  signs: 'symbols.group.signs',
  arrows: 'symbols.group.arrows',
};

/**
 * The keys of a symbol palette: Greek letters, signs and arrows, a kind to a
 * row, then a line saying that `\alpha` typed in the text writes α.
 *
 * - A key's tooltip is its command, so the palette teaches the shortcut.
 * - A press leaves the caret in the text, so several keys can be typed in a
 *   row.
 * - The keys are drawn in the font of what holds them.
 * - What holds them names them, as a group: the rows inside are named by
 *   kind.
 * @param props - See {@link SymbolGridProps}.
 * @returns The keys.
 */
export function SymbolGrid(props: SymbolGridProps): ReactElement {
  const { onPick } = props;
  const t = useChromeT();
  return (
    <div className="symbol-grid" onMouseDown={keepCaret}>
      {SYMBOL_GROUPS.map((group) => (
        <div
          key={group.id}
          className="symbol-grid__group"
          role="group"
          aria-label={t(GROUP_KEYS[group.id])}
        >
          {group.symbols.map(({ symbol, name, command }) => (
            <Button
              key={symbol}
              className="symbol-grid__key"
              size="small"
              variant="minimal"
              text={symbol}
              aria-label={name}
              title={`\\${command}`}
              onClick={() => {
                onPick(symbol);
              }}
            />
          ))}
        </div>
      ))}
      <p className="symbol-grid__hint">{t('symbols.hint')}</p>
    </div>
  );
}

// A press on a key, or between the keys, leaves the caret in the text.
function keepCaret(event: MouseEvent): void {
  event.preventDefault();
}
