import { Alert } from '@blueprintjs/core';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { SaveDocumentDialog } from '../../document/ui/SaveDocumentDialog.tsx';
import type {
  DocumentFormat,
  SaveDocumentChoice,
} from '../../document/ui/saveDocumentTypes.ts';
import { downloadBlob } from '../../download/core/downloadBlob.ts';
import {
  figureFileName,
  siteFigureExtension,
  siteFigureName,
} from '../../download/core/figureFileName.ts';
import { FIGURE_SVG_TYPE } from '../../download/core/figureSvg.ts';
import { errorMessage } from '../../error/core/toError.ts';
import { useChromeT } from '../../i18n/ui/useT.ts';
import type { ArchiveEntry } from '../../storage/core/backupFiles.ts';
import {
  siteDocumentExtension,
  siteDocumentName,
  writeSiteDocument,
} from '../../storage/core/siteDocument.ts';

/** What {@link useSaveFigureAs} saves. */
export interface SaveFigureAsOptions {
  /** The site, as the family names it and its figures name it, e.g. `3d`. */
  site: string;
  /**
   * The site's figure, carrying the state it opens again from.
   * @returns The SVG, or `undefined` while there is nothing to save.
   */
  figure: () => Promise<string | undefined>;
  /**
   * The name the dialog offers, without its extension.
   * @returns E.g. `ethanol-conformer-1`.
   */
  stem: () => string;
  /**
   * The preferences a document keeps as its workspace, keyed as the site's
   * bucket keeps them.
   * @default undefined — the document holds the figure alone
   */
  workspace?: () => Record<string, unknown>;
  /**
   * The site's other files, written into the document after the figure — what
   * the site's own Save writes, so Save as keeps the same document. The SVG
   * saved alone carries none of them.
   * @returns The files, each at the path it is unzipped to.
   * @default undefined — the figure is the document's only data
   */
  data?: () => Promise<readonly ArchiveEntry[]>;
  /**
   * Files the document carries beside its data, kept under `files/`: copies
   * for whoever unzips it, such as a table. The SVG saved alone carries none.
   * @returns The files, each at its path inside `files/`.
   * @default undefined — the document carries none
   */
  attachments?: () => Promise<readonly ArchiveEntry[]>;
  /**
   * The build that writes the document, e.g. `3d.cheminfo.org 1.4.0`.
   * @default undefined
   */
  generator?: string;
  /**
   * Told once the file is handed to the browser, with the name chosen, without
   * its extension, and what was saved: a site marks the document it wrote as
   * saved. Never told of a cancel, of a failure, or while there is nothing to
   * save.
   * @default undefined
   */
  onSaved?: (choice: { name: string; format: 'svg' | 'document' }) => void;
}

/** What {@link useSaveFigureAs} gives a site. */
export interface SaveFigureAs {
  /** Ask how to save the figure: Shift+Ctrl+S, or a Save as button. */
  open: () => void;
  /**
   * Save the figure at once, as the site's own SVG under the stem's name:
   * Ctrl+S. Nothing happens while there is no figure; a failure is said in
   * the same alert as one of Save as.
   */
  save: () => void;
  /** The dialog, and the alert saying why a save failed. */
  dialog: ReactElement;
}

/**
 * Save as, the same way on every site of the family: the site's own SVG,
 * which opens here again and anywhere as a picture, is offered first; the
 * site's document, `.<site>.zip`, holds the same figure, the site's other
 * files and the workspace beside it.
 * @param options - See {@link SaveFigureAsOptions}.
 * @returns The opener, and the dialog to render beside it.
 */
export function useSaveFigureAs(options: SaveFigureAsOptions): SaveFigureAs {
  const { site, figure, stem, workspace, data, attachments, generator } =
    options;
  const { onSaved } = options;
  const t = useChromeT();
  const [initial, setInitial] = useState<SaveDocumentChoice | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const formats: readonly [DocumentFormat, ...DocumentFormat[]] = [
    {
      id: 'svg',
      label: t('figure.saveSvg'),
      extension: siteFigureExtension(site),
      holdsParts: false,
    },
    {
      id: 'document',
      label: t('figure.saveDocument'),
      extension: siteDocumentExtension(site),
      holdsParts: true,
    },
  ];

  async function save(choice: SaveDocumentChoice): Promise<void> {
    const svg = await figure();
    if (svg === undefined) return;
    const figureName = siteFigureName(choice.name, site);
    if (choice.format === 'svg') {
      downloadBlob(new Blob([svg], { type: FIGURE_SVG_TYPE }), figureName);
      onSaved?.({ name: choice.name, format: 'svg' });
      return;
    }
    const kept =
      choice.workspace && workspace
        ? {
            preferences: {
              id: crypto.randomUUID(),
              name: choice.name,
              preferences: workspace(),
            },
          }
        : {};
    const [files, carried] = await Promise.all([
      data?.() ?? [],
      attachments?.() ?? [],
    ]);
    const document = await writeSiteDocument(
      {
        data: [{ path: figureName, content: svg }, ...files],
        attachments: carried,
        ...kept,
      },
      { site, ...(generator ? { generator } : {}) },
    );
    downloadBlob(document, siteDocumentName(choice.name, site));
    onSaved?.({ name: choice.name, format: 'document' });
  }

  const dialog = (
    <>
      <SaveDocumentDialog
        isOpen={initial !== null}
        onClose={() => setInitial(null)}
        formats={formats}
        initial={
          initial ?? { name: '', format: 'svg', view: false, workspace: true }
        }
        parts={{ view: false, workspace: workspace !== undefined }}
        onSave={(choice) => {
          setInitial(null);
          save(choice).catch((error: unknown) => {
            setFailure(errorMessage(error));
          });
        }}
      />
      <Alert
        isOpen={failure !== null}
        icon="error"
        intent="danger"
        canEscapeKeyCancel
        canOutsideClickCancel
        confirmButtonText={t('figure.close')}
        onClose={() => setFailure(null)}
      >
        {failure}
      </Alert>
    </>
  );
  async function saveAtOnce(): Promise<void> {
    const svg = await figure();
    if (svg === undefined) return;
    downloadBlob(
      new Blob([svg], { type: FIGURE_SVG_TYPE }),
      figureFileName(stem(), svg),
    );
  }

  return {
    save: () => {
      saveAtOnce().catch((error: unknown) => {
        setFailure(errorMessage(error));
      });
    },
    open: () =>
      setInitial({
        name: stem(),
        format: 'svg',
        view: false,
        workspace: true,
      }),
    dialog,
  };
}
