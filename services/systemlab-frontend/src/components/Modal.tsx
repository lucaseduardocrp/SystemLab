import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useI18n } from '../i18n';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** Action row pinned below the scrolling body. */
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

// Open modals, topmost last: Escape closes one at a time and the page scroll stays locked until the last one closes.
const openModals: symbol[] = [];

/**
 * The one modal of the app. Every dialog goes through it so they all share the same look and behaviour:
 * a close (X) button, closing on overlay click or Escape, focus moved inside and restored afterwards, and a locked page scroll.
 */
export function Modal({ open, onClose, title, description, footer, size = 'md', children }: ModalProps) {
  const { t } = useI18n();
  const titleId = useId();
  const descriptionId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const pressedOnOverlay = useRef(false);
  // Read through a ref so a new onClose each render does not re-run the focus/scroll effect.
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const id = Symbol('modal');
    openModals.push(id);
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const node = dialog.current;
    (node?.querySelector<HTMLElement>('[data-autofocus], input, select, textarea') ?? node)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (openModals[openModals.length - 1] !== id) return;
      if (event.key === 'Escape') { event.stopPropagation(); close.current(); return; }
      if (event.key !== 'Tab' || !node) return;
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (!items.length) { event.preventDefault(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === node)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      openModals.splice(openModals.indexOf(id), 1);
      if (!openModals.length) document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    // Closing needs the press AND the release on the overlay, so dragging a text selection out of the dialog never dismisses it.
    <div
      className="modal-overlay"
      onMouseDown={(event) => { pressedOnOverlay.current = event.target === event.currentTarget; }}
      onClick={(event) => { if (pressedOnOverlay.current && event.target === event.currentTarget) onClose(); pressedOnOverlay.current = false; }}
    >
      <div ref={dialog} className={`modal modal-${size}`} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} tabIndex={-1}>
        <header className="modal-header">
          <div className="modal-heading">
            <h2 id={titleId} className="modal-title">{title}</h2>
            {description && <div id={descriptionId} className="modal-description">{description}</div>}
          </div>
          <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label={t.common.close} title={t.common.close}><X size={16} /></button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-footer">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
