import { Button } from '@blueprintjs/core';
import type { ReactElement } from 'react';

import { useChromeT } from '../../i18n/ui/useT.ts';

import { GlossaryText } from './GlossaryText.tsx';

/** What {@link PracticeIntro} needs. */
export interface PracticeIntroProps {
  /** How the page is worked; may carry `[[term]]` markers. */
  text: string;
  /** Close the note. */
  onClose: () => void;
}

/**
 * The note saying how a practice page is worked, with the cross that closes
 * it.
 * @param props - See {@link PracticeIntroProps}.
 * @returns The note.
 */
export function PracticeIntro(props: PracticeIntroProps): ReactElement {
  const { text, onClose } = props;
  const t = useChromeT();
  return (
    <div className="practice-intro" role="note">
      <p className="practice-intro__text">
        <GlossaryText text={text} />
      </p>
      <Button
        className="no-print"
        variant="minimal"
        size="small"
        icon="cross"
        aria-label={t('pedagogy.closeIntro')}
        title={t('pedagogy.closeIntro')}
        onClick={onClose}
      />
    </div>
  );
}
