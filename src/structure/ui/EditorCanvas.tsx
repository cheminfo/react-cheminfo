import type { CSSProperties, ReactElement } from 'react';
import { useCallback, useState } from 'react';
import type {
  CanvasEditorInputFormat,
  CanvasEditorOnChangeMolecule,
  CanvasEditorOnChangeReaction,
} from 'react-ocl';
import { CanvasMoleculeEditor, CanvasReactionEditor } from 'react-ocl';

import type {
  StructureEditorChange,
  StructureEditorMode,
} from './editorChange.ts';
import { moleculeChange, reactionChange } from './editorChange.ts';

interface EditorCanvasProps {
  /** Called on every stroke, with the editor read out synchronously. */
  onChange: (change: StructureEditorChange) => void;
  /**
   * Draw a query fragment rather than a whole structure, which is what a
   * substructure filter needs.
   * @default false
   */
  fragment?: boolean;
  /**
   * How `value` is written.
   * @default 'idcode'
   */
  inputFormat?: CanvasEditorInputFormat;
  /**
   * What the canvas holds when it appears. Read once, at mount: the editor is
   * uncontrolled, so feeding a later value back would replace the structure
   * and reset every coordinate under the pen.
   * @default ''
   */
  value?: string;
  /**
   * Whether the editor draws one structure or a reaction.
   * @default 'molecule'
   */
  mode?: StructureEditorMode;
  /**
   * How many times the toolbar floor made the box taller. A raise after mount
   * rebuilds the editor, so the structure is fitted to the box it is shown in.
   * @default 0
   */
  raises?: number;
}

/**
 * The react-ocl canvas, filling whatever box it is put in.
 *
 * Its value is frozen at mount, so the caller remounts it — by changing its
 * `key` — to load a different structure into it.
 *
 * OpenChemLib fits the structure to the canvas when it is loaded, and on a
 * later resize only shrinks it when it no longer fits. So when the box is made
 * taller right after mount, the editor is built again at the new size, unless
 * it is empty or something was drawn on it.
 * @param props - What to draw, how it is written, and where to send it.
 * @returns The canvas.
 */
export function EditorCanvas(props: EditorCanvasProps): ReactElement {
  const {
    onChange,
    fragment = false,
    inputFormat = 'idcode',
    value = '',
    mode = 'molecule',
    raises = 0,
  } = props;
  const [initialValue] = useState(value);
  const [edited, setEdited] = useState(false);
  const [fitted, setFitted] = useState(raises);
  if (raises !== fitted && !edited && initialValue !== '') {
    setFitted(raises);
  }

  // The event describes the editor only while the callback runs, so it is read
  // out now and whatever waiting there is happens afterwards.
  const handleMolecule = useCallback(
    (event: CanvasEditorOnChangeMolecule) => {
      setEdited(true);
      onChange(moleculeChange(event));
    },
    [onChange],
  );

  const handleReaction = useCallback(
    (event: CanvasEditorOnChangeReaction) => {
      setEdited(true);
      onChange(reactionChange(event));
    },
    [onChange],
  );

  return (
    <div style={CANVAS_STYLE}>
      {mode === 'reaction' ? (
        <CanvasReactionEditor
          key={fitted}
          width="100%"
          height="100%"
          fragment={fragment}
          inputFormat={inputFormat}
          inputValue={initialValue}
          onChange={handleReaction}
        />
      ) : (
        <CanvasMoleculeEditor
          key={fitted}
          width="100%"
          height="100%"
          fragment={fragment}
          inputFormat={inputFormat}
          inputValue={initialValue}
          onChange={handleMolecule}
        />
      )}
    </div>
  );
}

/**
 * The canvas measures its container in pixels, so it is taken out of the
 * height computation: otherwise the container and the canvas grow each other
 * without ever settling.
 */
const CANVAS_STYLE: CSSProperties = { position: 'absolute', inset: 0 };
