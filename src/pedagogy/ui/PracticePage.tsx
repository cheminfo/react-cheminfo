import type { ReactElement, ReactNode } from 'react';

import { HelpIcon } from '../../help/ui/HelpIcon.tsx';
import { useChromeT } from '../../i18n/ui/useT.ts';
import { PagePart } from '../../share/ui/PagePart.tsx';

import { GlossaryText } from './GlossaryText.tsx';

/** What {@link PracticePage} needs. */
export interface PracticePageProps {
  /** The page's heading. */
  title: string;
  /**
   * One or two sentences saying how the page is worked, opened from the help
   * glyph beside the title; may carry `[[term]]` markers.
   */
  lead: string;
  /**
   * The calculator: anything typed into it is worked out. A link hides it as
   * the part `playground`.
   * @default undefined — the page is its graded series alone
   */
  playground?: ReactNode;
  /** The graded series. A link hides it as the part `exercises`. */
  exercises: ReactNode;
}

/**
 * The layout every tool of a practice site shares: its title, with the lead
 * behind a help glyph so the page opens on the work, the calculator when it
 * has one, then the graded series. Its classes are styled by
 * `react-cheminfo/styles/practice.css`.
 * @param props - See {@link PracticePageProps}.
 * @returns The page.
 */
export function PracticePage(props: PracticePageProps): ReactElement {
  const { title, lead, playground, exercises } = props;
  const t = useChromeT();
  return (
    <div className="tool-page practice-page">
      <header className="page-head practice-page__head">
        <h1 className="page__title">{title}</h1>
        <HelpIcon
          content={{ body: <GlossaryText text={lead} /> }}
          placement="bottom"
          size={14}
        />
      </header>
      {playground === undefined ? null : (
        <PagePart part="playground">
          <section className="panel" aria-labelledby="calculator-heading">
            <h2 className="panel__title" id="calculator-heading">
              {t('pedagogy.calculator')}
            </h2>
            {playground}
          </section>
        </PagePart>
      )}
      <PagePart part="exercises">
        <section className="panel" aria-labelledby="questions-heading">
          {exercises}
        </section>
      </PagePart>
    </div>
  );
}
