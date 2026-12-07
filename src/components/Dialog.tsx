import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

type Props = { title: string; onClose: () => void; children: ReactNode; big?: boolean };

/** A pop-up window. Escape, the close button or a click outside all close it. */
export function Dialog({ title, onClose, children, big }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  // Drawn at the end of the page, so it doesn't pick up styles from where it was opened.
  return createPortal(
    <dialog
      ref={dialog}
      className={big ? 'big' : ''}
      aria-label={title}
      onClose={onClose}
      onClick={event => {
        if (event.target === dialog.current) close();
      }}
    >
      <div className="sheet">
        <h2>{title}</h2>
        {children}
        <button className="icon close" aria-label="Close" onClick={close}>
          <X size={20} />
        </button>
      </div>
    </dialog>,
    document.body,
  );
}
