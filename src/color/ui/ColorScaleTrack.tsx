import type { CSSProperties, KeyboardEvent, ReactElement } from 'react';
import { useRef } from 'react';

import { usePointerDrag } from '../../hooks/ui/usePointerDrag.ts';
import { useChromeT } from '../../i18n/ui/useT.ts';
import { sliderKeyValue } from '../../range/core/sliderKey.ts';
import type { ColorScale, ColorStop } from '../core/interpolate.ts';
import { addColorStop, moveColorStop } from '../core/stops.ts';

import { ColorScaleBar } from './ColorScaleBar.tsx';

const STRIP_HEIGHT = 28;
const STRIP_SAMPLES = 64;
const SWATCH_SIZE = 14;
const KEY_STEP = 0.01;
const KEY_STEP_LARGE = 0.1;

/** What {@link ColorScaleTrack} draws and hands back. */
export interface ColorScaleTrackProps {
  /** The scale being edited. */
  scale: ColorScale;
  /** The anchor whose colour and position the editor shows. */
  selected: number;
  /** The anchor pointed at, which Backspace would remove. */
  hovered: number | null;
  /** Called when an anchor is clicked, focused, dragged or added. */
  onSelect: (index: number) => void;
  /** Called when an anchor is pointed at, and with `null` when it is left. */
  onHover: (index: number | null) => void;
  /** Called with the anchors after every add or move. */
  onChange: (stops: ColorStop[]) => void;
  /** Called when an anchor asks to be removed, from the keyboard. */
  onRemove: (index: number) => void;
  /** Called when an anchor is double-clicked, to recolour it. */
  onPick: () => void;
}

/**
 * The scale as one strip with its anchors on it: a click on the strip adds an
 * anchor there, and an anchor is dragged along it.
 * @param props - See {@link ColorScaleTrackProps}.
 * @returns The strip and its anchors.
 */
export function ColorScaleTrack(props: ColorScaleTrackProps): ReactElement {
  const {
    scale,
    selected,
    hovered,
    onSelect,
    onHover,
    onChange,
    onRemove,
    onPick,
  } = props;
  const t = useChromeT();
  // The anchors as the drag left them: a pointer can move twice before the
  // page renders the first move, and the second must not undo it.
  const drag = useRef<{ index: number; stops: ColorStop[] } | null>(null);
  const { onPointerDown } = usePointerDrag({
    // A press on an anchor drags it; one on the strip adds an anchor there
    // and drags that.
    onPress: (press) => {
      const { target, currentTarget, clientX } = press;
      const anchor =
        target instanceof Element
          ? target.closest<HTMLElement>('[data-anchor]')
          : null;
      let index = Number(anchor?.dataset.anchor);
      let stops = [...scale.stops];
      if (anchor === null) {
        const added = addColorStop(scale, positionOf(clientX, currentTarget));
        if (added === null) return false;
        ({ index, stops } = added);
        onChange(stops);
      }
      press.preventDefault();
      anchor?.focus({ focusVisible: false });
      drag.current = { index, stops };
      onSelect(index);
      return true;
    },
    onMove: (event) => {
      const held = drag.current;
      if (held === null || !(event.currentTarget instanceof Element)) return;
      const moved = moveColorStop(
        held.stops,
        held.index,
        positionOf(event.clientX, event.currentTarget),
      );
      drag.current = moved;
      onChange(moved.stops);
      onSelect(moved.index);
      onHover(moved.index);
    },
    onEnd: () => {
      drag.current = null;
    },
  });

  function nudge(event: KeyboardEvent<HTMLSpanElement>, index: number): void {
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      event.stopPropagation();
      onRemove(index);
      return;
    }
    // From the keyboard an anchor stops at its neighbours, so focus stays on
    // the anchor being moved.
    const position = sliderKeyValue(scale.stops[index]?.position ?? 0, event, {
      min: scale.stops[index - 1]?.position ?? 0,
      max: scale.stops[index + 1]?.position ?? 1,
      step: KEY_STEP,
      page: KEY_STEP_LARGE,
    });
    if (position === null) return;
    event.preventDefault();
    onChange(moveColorStop(scale.stops, index, position).stops);
  }

  return (
    <div style={TRACK_STYLE} onPointerDown={onPointerDown}>
      <ColorScaleBar
        scale={scale}
        height={STRIP_HEIGHT}
        samples={STRIP_SAMPLES}
        label={t('color.scaleBeingEdited')}
      />
      {scale.stops.map((anchor, index) => (
        <span
          // An anchor has no identity but its rank, and keeping the element
          // keeps the focus on it while it is dragged past a neighbour.
          key={`anchor-${String(index)}`}
          data-anchor={index}
          role="slider"
          tabIndex={0}
          aria-label={t('color.anchorPosition', { index: index + 1 })}
          aria-valuemin={0}
          aria-valuemax={1}
          aria-valuenow={anchor.position}
          title={anchor.color}
          style={{
            ...ANCHOR_STYLE,
            left: `${String(anchor.position * 100)}%`,
            zIndex: index === selected ? 2 : 1,
          }}
          onFocus={() => {
            onSelect(index);
          }}
          onKeyDown={(event) => {
            nudge(event, index);
          }}
          onPointerEnter={() => {
            if (drag.current === null) onHover(index);
          }}
          onPointerLeave={() => {
            if (drag.current === null) onHover(null);
          }}
          onDoubleClick={onPick}
        >
          <span style={NEEDLE_STYLE} />
          <span
            style={{
              ...SWATCH_STYLE,
              background: anchor.color,
              boxShadow:
                index === selected
                  ? SELECTED_RING
                  : index === hovered
                    ? HOVERED_RING
                    : SWATCH_STYLE.boxShadow,
            }}
          />
        </span>
      ))}
    </div>
  );
}

/**
 * Where along the strip a pointer stands.
 * @param clientX - The pointer, across the window.
 * @param strip - The strip.
 * @returns The position, 0 at its left end and 1 at its right end.
 */
function positionOf(clientX: number, strip: Element): number {
  const box = strip.getBoundingClientRect();
  return box.width === 0 ? 0 : (clientX - box.left) / box.width;
}

const SELECTED_RING = '0 0 0 2px var(--accent)';
const HOVERED_RING = '0 0 0 2px var(--text-muted)';

const TRACK_STYLE = {
  position: 'relative',
  margin: `0 ${String(SWATCH_SIZE / 2 + 2)}px`,
  paddingBottom: SWATCH_SIZE + 4,
  cursor: 'copy',
  touchAction: 'none',
  userSelect: 'none',
} as const satisfies CSSProperties;

const ANCHOR_STYLE = {
  position: 'absolute',
  top: -3,
  bottom: 0,
  display: 'flex',
  width: SWATCH_SIZE + 4,
  flexDirection: 'column',
  alignItems: 'center',
  cursor: 'ew-resize',
  outline: 'none',
  transform: 'translateX(-50%)',
} as const satisfies CSSProperties;

const NEEDLE_STYLE = {
  width: 3,
  height: STRIP_HEIGHT + 6,
  border: '1px solid var(--text)',
  borderRadius: 2,
  background: 'var(--surface)',
} as const satisfies CSSProperties;

const SWATCH_STYLE = {
  width: SWATCH_SIZE,
  height: SWATCH_SIZE,
  marginTop: -2,
  border: '2px solid var(--surface)',
  borderRadius: 4,
  boxShadow: '0 0 0 1px var(--border-strong)',
} as const satisfies CSSProperties;
