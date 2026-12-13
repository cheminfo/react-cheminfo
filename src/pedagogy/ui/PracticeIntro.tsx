import { Button } from '@blueprintjs/core';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { useChromeT } from '../../i18n/ui/useT.ts';
import { EMBED_PARAM } from '../../share/core/config.ts';
import {
  readStorageEntry,
  versionedStorageKey,
  writeStorageEntry,
} from '../../state/core/storageEntry.ts';

import { GlossaryText } from './GlossaryText.tsx';

/** What {@link PracticeIntro} needs. */
export interface PracticeIntroProps {
  /** The page it explains, which names where its closing is kept. */
  page: string;
  /** How the page is worked; may carry `[[term]]` markers. */
  text: string;
}

/**
 * How a practice page is worked, said once: on a first visit, until it is
 * closed, after which the help glyph beside the title keeps it. A framed page
 * leaves it out, since the course around it explains the exercise.
 * @param props - See {@link PracticeIntroProps}.
 * @returns The note, or nothing once it was closed.
 */
export function PracticeIntro(props: PracticeIntroProps): ReactElement | null {
  const { page, text } = props;
  const t = useChromeT();
  const key = versionedStorageKey(`practice-intro:${page}`, 1);
  const [shown, setShown] = useState(
    () => !isFramed() && readStorageEntry(key) !== true,
  );
  if (!shown) return null;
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
        onClick={() => {
          writeStorageEntry(key, true);
          setShown(false);
        }}
      />
    </div>
  );
}

function isFramed(): boolean {
  const search = globalThis.location?.search;
  return search !== undefined && new URLSearchParams(search).has(EMBED_PARAM);
}
