import { useCallback, useState, type KeyboardEvent, type PointerEvent } from 'react';

export interface PanelWidth {
  width: number;
  min: number;
  max: number;
  resize: (width: number) => void;
  reset: () => void;
}

/** Width of a side panel, clamped and remembered between visits. */
export function usePanelWidth(name: string, initial: number, min: number, max: number): PanelWidth {
  const key = `systemlab:panel:${name}`;
  const clamp = useCallback((value: number) => Math.round(Math.min(max, Math.max(min, value))), [min, max]);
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
  return { width, min, max, resize, reset };
}

/** Drag handle on a panel border. `edge` is the side of the panel it sits on. Double-click restores the default. */
export function PanelResizer({ panel, edge, label }: { panel: PanelWidth; edge: 'left' | 'right'; label: string }) {
  const direction = edge === 'right' ? 1 : -1;

  const start = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const handle = event.currentTarget;
    const origin = event.clientX;
    // The panel may be narrower than the stored width on small windows, so measure what is on screen.
    const initial = panel.width;
    handle.setPointerCapture(event.pointerId);
    const move = (moved: globalThis.PointerEvent) => panel.resize(initial + (moved.clientX - origin) * direction);
    const stop = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('lostpointercapture', stop);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('lostpointercapture', stop);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    panel.resize(panel.width + (event.key === 'ArrowRight' ? 16 : -16) * direction);
  };

  return (
    <div
      className={`panel-resizer edge-${edge}`} role="separator" aria-orientation="vertical" aria-label={label} title={label} tabIndex={0}
      aria-valuenow={panel.width} aria-valuemin={panel.min} aria-valuemax={panel.max}
      onPointerDown={start} onKeyDown={onKeyDown} onDoubleClick={panel.reset}
    />
  );
}
