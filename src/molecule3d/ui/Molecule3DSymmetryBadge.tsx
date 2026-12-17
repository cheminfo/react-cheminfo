/**
 * The point group of the model on screen, in the top-right corner of the
 * canvas while its elements are drawn: the symbol, the tolerance it was read
 * at, a warning when the operations found do not form a group, and the way to
 * SymmeTry, which studies the molecule further.
 */

import { Icon } from '@blueprintjs/core';
import type { CSSProperties, ReactElement } from 'react';
import { useCallback } from 'react';

import { siteById, siteDisplayName } from '../../ecosystem/core/lookup.ts';
import { formatDecimal } from '../../format/core/numbers.ts';
import { useAsync } from '../../hooks/ui/useAsync.ts';
import { useLanguage } from '../../i18n/ui/useLanguage.ts';
import { useChromeT } from '../../i18n/ui/useT.ts';
import { useSiteLanguage } from '../../language/ui/siteLanguageContext.ts';
import { pointGroupBySlug } from '../../pointGroups/core/pointGroupTable.ts';
import { symbolParts } from '../../pointGroups/core/symbol.ts';
import { TOKEN } from '../../tokens/core/familyTokens.ts';
import { symmetryPageUrl } from '../core/symmetryLink.ts';
import type { SymmetryReport } from '../core/symmetryScene.ts';
import { MAX_SYMMETRY_ATOMS } from '../core/symmetryScene.ts';

/** Props of {@link Molecule3DSymmetryBadge}. */
export interface Molecule3DSymmetryBadgeProps {
  /** What the elements were drawn from. */
  report: SymmetryReport;
  /** What the molecule is called on SymmeTry. */
  name: string;
}

/**
 * The badge.
 * @param props - See {@link Molecule3DSymmetryBadgeProps}.
 * @returns The badge, or nothing for a single atom.
 */
export function Molecule3DSymmetryBadge(
  props: Molecule3DSymmetryBadgeProps,
): ReactElement | null {
  const { report, name } = props;
  const t = useChromeT();
  const language = useLanguage();
  // What the Tools menu carries: a language only once the page names one.
  const linkLanguage = useSiteLanguage();
  const site = siteById('symmetry');
  const linking = useCallback(
    () =>
      symmetryPageUrl(report.atoms, {
        tolerance: report.tolerance,
        name,
        language: linkLanguage,
      }),
    [report, name, linkLanguage],
  );
  const link = useAsync(report.group === null ? null : linking);
  // A link answering an earlier molecule is never offered for this one.
  const href =
    link.status === 'success' && !link.pending ? link.data : undefined;

  if (report.group === null) {
    if (report.atoms.length < 2) return null;
    return (
      <div style={BADGE_STYLE} data-testid="molecule3d-symmetry-badge">
        <span style={NOTE_STYLE}>
          {report.atoms.length > MAX_SYMMETRY_ATOMS
            ? t('molecule3d.symmetryTooLarge', {
                count: report.atoms.length,
                limit: MAX_SYMMETRY_ATOMS,
              })
            : t('molecule3d.symmetryUnread')}
        </span>
      </div>
    );
  }
  const group = pointGroupBySlug(report.group);
  const symbol = symbolParts(group?.schoenflies ?? report.group);
  return (
    <div style={BADGE_STYLE} data-testid="molecule3d-symmetry-badge">
      <span style={LINE_STYLE}>
        <span
          style={SYMBOL_STYLE}
          title={t('molecule3d.pointGroup')}
          data-testid="molecule3d-point-group"
        >
          {symbol.letter}
          {symbol.subscript === '' ? null : <sub>{symbol.subscript}</sub>}
        </span>
        <span style={NOTE_STYLE}>
          {t('molecule3d.symmetryAt', {
            tolerance: formatDecimal(report.tolerance, 2, language),
          })}
        </span>
      </span>
      {report.closed ? null : (
        <span style={WARNING_STYLE} data-testid="molecule3d-symmetry-open">
          <Icon icon="warning-sign" size={12} />
          {t('molecule3d.symmetryNotClosed')}
        </span>
      )}
      {href === undefined ? null : (
        <a
          className="no-print"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('molecule3d.openInSite', { site: siteDisplayName(site) })}
        </a>
      )}
    </div>
  );
}

/**
 * Over the canvas, clear of the toolbars on the left; it takes its own
 * clicks, and leaves every other one to the scene.
 */
const BADGE_STYLE: CSSProperties = {
  position: 'absolute',
  top: 8,
  right: 8,
  zIndex: 2,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-end',
  gap: 2,
  maxWidth: 220,
  padding: '4px 8px',
  border: `1px solid ${TOKEN.border}`,
  borderRadius: TOKEN.radius,
  background: TOKEN.surface,
  boxShadow: TOKEN.shadowSmall,
  fontSize: 12,
  textAlign: 'right',
};

const LINE_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'baseline',
  gap: 6,
};

const SYMBOL_STYLE: CSSProperties = { fontSize: 18, fontWeight: 700 };

const NOTE_STYLE: CSSProperties = { color: TOKEN.textMuted };

const WARNING_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  color: TOKEN.warning,
};
