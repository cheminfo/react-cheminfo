import type { ReactElement } from 'react';
import { useRef } from 'react';
import { Toolbar } from 'react-science/ui';

import { useOpenFigure } from '../../host/ui/useOpenFigure.tsx';
import { useChromeT } from '../../i18n/ui/useT.ts';
import { PanelFrame } from '../../panel/ui/PanelFrame.tsx';
import { PanelCount, PanelSearch } from '../../panel/ui/PanelSearch.tsx';
import { PanelSettingsButton } from '../../panel/ui/PanelSettingsButton.tsx';
import { BackupToolbarItems } from '../../storage/ui/BackupToolbarItems.tsx';
import type { FolderExample } from '../../storage/ui/ExamplesSection.tsx';
import { FolderSearchField } from '../../storage/ui/FolderSearch.tsx';
import { SaveToolbarItems } from '../../storage/ui/SaveToolbarItems.tsx';
import { useSaveSettings } from '../../storage/ui/useSaveSettings.tsx';
import { useSiteBackup } from '../../storage/ui/useSiteBackup.tsx';

import { FolderPanelSections } from './FolderPanelSections.tsx';
import type {
  EditorFolderPanelOpenFileProps,
  EditorFolderPanelProps,
} from './folderPanelProps.ts';

export type {
  EditorFolderDrafts,
  EditorFolderExamples,
  EditorFolderSaved,
} from './FolderPanelSections.tsx';
export type {
  EditorFolderPanelBaseProps,
  EditorFolderPanelOpenFileProps,
  EditorFolderPanelProps,
} from './folderPanelProps.ts';

/**
 * The folder panel of an editor, as every editor of the family assembles it.
 * From the top: where the document on screen is, the drafts this browser
 * keeps as you work, the files of the folder Save keeps them in, those saved
 * in this browser under a name, then the examples to start from, all found
 * through one search. The toolbar saves the document on this computer or in
 * this browser, backs up and restores; the gear says where Ctrl+S keeps a new
 * document. A file of the folder opens as a figure of the site, or, with
 * `openFile`, the site's own way.
 * @param props - See {@link EditorFolderPanelProps} and
 * {@link EditorFolderPanelOpenFileProps}.
 * @returns The panel.
 */
export function EditorFolderPanel<D, E extends FolderExample>(
  props: EditorFolderPanelProps<D, E> | EditorFolderPanelOpenFileProps<D, E>,
): ReactElement {
  const { name, testId, site, saver, notify, empty, file } = props;
  const { backup: siteBackup, onOpen, onWorkspace, keepInFile } = props;
  const { openFile } = props;
  const {
    savePlaces,
    afterSave,
    afterBackup,
    frame: Frame = PanelFrame,
  } = props;
  const t = useChromeT();
  // The file of the folder being opened, which Save writes over once it is.
  const opening = useRef<FileSystemFileHandle | null>(null);
  const backup = useSiteBackup(siteBackup);
  const saving = useSaveSettings(saver);
  const opener = useOpenFigure({
    site,
    onOpen: async (carried) => {
      await onOpen?.(carried);
      if (opening.current) keepInFile?.(opening.current);
    },
    ...(onWorkspace ? { onWorkspace } : {}),
  });

  function openFromFolder(opened: File, handle: FileSystemFileHandle): void {
    if (openFile) {
      void openByTheSite(openFile, opened, handle).catch(() => {
        notify(t('figure.notAFigure', { file: opened.name }), 'danger');
      });
      return;
    }
    opening.current = handle;
    void opener.open(opened).finally(() => {
      opening.current = null;
    });
  }

  return (
    <PanelSearch>
      <Frame
        testId={testId}
        toolbar={
          <>
            <Toolbar aria-label={t('editor.folder.actions', { name })}>
              <SaveToolbarItems
                saver={saver}
                notify={notify}
                disabled={empty}
                places={savePlaces}
              />
              {afterSave}
              <BackupToolbarItems actions={backup} />
              {afterBackup}
            </Toolbar>
            <FolderSearchField />
            <PanelCount />
            <PanelSettingsButton panel={name} {...saving.settings} />
          </>
        }
      >
        {saving.settings.isOpen ? (
          saving.view
        ) : (
          <FolderPanelSections
            {...props}
            file={file}
            onFolderFile={openFromFolder}
          />
        )}
        {opener.dialog}
        {backup.dialogs}
      </Frame>
    </PanelSearch>
  );
}

// A site's open that throws and one that rejects are the same to the panel.
async function openByTheSite(
  openFile: (file: File, handle: FileSystemFileHandle) => void | Promise<void>,
  file: File,
  handle: FileSystemFileHandle,
): Promise<void> {
  await openFile(file, handle);
}
