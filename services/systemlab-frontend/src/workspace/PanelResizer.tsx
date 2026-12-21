import { useCallback, useMemo, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';

/** Room the centre column always keeps while a side panel is dragged wider. */
const CENTER_MIN = 320;
const KEY_STEP = 16;
const KEY_STEP_LARGE = 64;
/** Layouts a panel belongs to; the width is a CSS variable on this element. */
const SCOPE = '.workspace-body, .practice-body, .canvas-shell';
const FILL = ':scope > main, :scope > .canvas';

export interface PanelWidth {
  width: number;
  min: number;
  max: number;
  /** CSS variable the layout reads the width from. */
  cssVar: string;
  /** Spread into the layout container's `style`. */
  style: CSSProperties;
  /** Commit a final width (clamped, remembered between visits). */
  resize: (width: number) => void;
  reset: () => void;
}

/** Width of a side panel, clamped and remembered between visits. `cssVar` is the variable the stylesheet sizes the panel with. */
export function usePanelWidth(name: string, initial: number, min: number, max: number, cssVar: string): PanelWidth {
  const key = `systemlab:panel:${name}`;
  const clamp = useCallback((value: number) => Math.min(max, Math.max(min, value)), [min, max]);
  const [width, setWidth] = useState(() => {
    const stored = Number(localStorage.getItem(key));
    return stored ? clamp(stored) : initial;
  });
  const resize = useCallback((value: number) => {
    const next = clamp(value);
    setWidth(next);
    localStorage.setItem(key, String(next));
  }, [key, clamp]);
  const reset = useCallback(() => {
    setWidth(initial);
    localStorage.removeItem(key);
  }, [key, initial]);
  const style = useMemo(() => ({ [cssVar]: `${width}px` }) as CSSProperties, [cssVar, width]);
  return { width, min, max, cssVar, style, resize, reset };
}

/**
 * Drag handle on a panel border. `edge` is the side of the panel it sits on. Double-click restores the default.
 *
 * Dragging follows the pointer 1:1 and never touches React: each frame writes the width straight to the layout's CSS variable,
 * starting from the width actually on screen and capped by the room left for the centre column, so there is no dead zone at
 * either end. The width is committed (state + storage) once, on release.
 */
export function PanelResizer({ panel, edge, label }: { panel: PanelWidth; edge: 'left' | 'right'; label: string }) {
  const direction = edge === 'right' ? 1 : -1;

  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget;
    const scope = handle.closest<HTMLElement>(SCOPE);
    // The panel is the handle's parent (side panels) or the element before it (the palette).
    const panelElement = handle.parentElement?.matches(SCOPE) ? handle.previousElementSibling : handle.parentElement;
    if (!scope || !panelElement) return;

    const origin = event.clientX;
    const startWidth = panelElement.getBoundingClientRect().width;
    const fill = scope.querySelector<HTMLElement>(FILL);
    const room = fill ? fill.getBoundingClientRect().width - CENTER_MIN : Infinity;
    const limit = Math.max(panel.min, Math.min(panel.max, startWidth + room));
    const clamp = (value: number) => Math.min(limit, Math.max(panel.min, value));

    let target = startWidth;
    let frame = 0;
    const paint = () => { frame = 0; scope.style.setProperty(panel.cssVar, `${target}px`); };
    const move = (moved: globalThis.PointerEvent) => {
      target = clamp(startWidth + (moved.clientX - origin) * direction);
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const finish = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', finish);
      handle.removeEventListener('pointercancel', finish);
      handle.removeEventListener('lostpointercapture', finish);
      if (frame) cancelAnimationFrame(frame);
      document.body.classList.remove('is-resizing');
      handle.classList.remove('dragging');
      panel.resize(target);
    };

    handle.setPointerCapture(event.pointerId);
    handle.classList.add('dragging');
    document.body.classList.add('is-resizing');
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
    handle.addEventListener('lostpointercapture', finish);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') panel.resize(panel.width + (event.key === 'ArrowRight' ? step : -step) * direction);
    else if (event.key === 'Home') panel.resize(panel.min);
    else if (event.key === 'End') panel.resize(panel.max);
    else return;
    event.preventDefault();
  };

  return (
    <div
      className={`panel-resizer edge-${edge}`} role="separator" aria-orientation="vertical" aria-label={label} title={label} tabIndex={0}
      aria-valuenow={Math.round(panel.width)} aria-valuemin={panel.min} aria-valuemax={panel.max}
      onPointerDown={start} onKeyDown={onKeyDown} onDoubleClick={panel.reset}
    />
  );
}
