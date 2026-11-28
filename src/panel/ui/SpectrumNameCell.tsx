/**
 * The name of a spectrum in a viewer's list: a click works on the spectrum, a
 * double click renames it in place, because a name is what a chemist tells
 * scans apart by and a file's own titles are often the same string a dozen
 * times over.
 */

import type { ReactElement } from 'react';
import { useState } from 'react';

import { RenameField } from '../../shared/ui/RenameField.tsx';

/** Props of {@link SpectrumNameCell}. */
export interface SpectrumNameCellProps {
  /** What the spectrum is called. */
  name: string;
  /** The line under the name, saying what kind of spectrum it is. */
  subtitle: string;
  /** Work on this spectrum. */
  onSelect: () => void;
  /**
   * Take the name typed.
   * @param name - The new name, trimmed and never empty.
   */
  onRename: (name: string) => void;
}

/**
 * The cell. The name is renamed in the family's field (`RenameField`): Enter
 * or leaving it takes the name typed; Escape, or a field left empty, abandons
 * the rename, since a nameless spectrum could not be told apart in the list.
 * @param props - See {@link SpectrumNameCellProps}.
 * @returns The name, or the box it is being renamed in.
 */
export function SpectrumNameCell(props: SpectrumNameCellProps): ReactElement {
  const { name, subtitle, onSelect, onRename } = props;
  const [renaming, setRenaming] = useState(false);

  if (!renaming) {
    return (
      <button
        type="button"
        style={NAME_STYLE}
        title="Click to work on this spectrum, double click to rename it"
        onClick={onSelect}
        onDoubleClick={() => setRenaming(true)}
      >
        <span style={NAME_TEXT_STYLE}>{name}</span>
        <span style={SUBTITLE_STYLE}>{subtitle}</span>
      </button>
    );
  }
  return (
    <RenameField
      name={name}
      label={`Name of ${name}`}
      onDone={(typed) => {
        setRenaming(false);
        const next = typed?.trim() ?? '';
        if (next !== '') onRename(next);
      }}
    />
  );
}

const NAME_STYLE = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 1,
  flex: '1 1 1px',
  minWidth: 0,
  padding: '1px 2px',
  border: 'none',
  background: 'none',
  color: 'inherit',
  font: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
} as const;

/** One line, cut short rather than wrapped: the rows stay a fixed height. */
const NAME_TEXT_STYLE = {
  maxWidth: '100%',
  fontSize: 12,
  fontWeight: 600,
  lineHeight: 1.2,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
} as const;

const SUBTITLE_STYLE = {
  maxWidth: '100%',
  fontSize: 10,
  lineHeight: 1.2,
  opacity: 0.7,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
} as const;
