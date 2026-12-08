import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

type Props = { title: string; onClose: () => void; children: ReactNode; big?: boolean };

/** A pop-up window. Escape, the close button or a click outside all close it. */
export function Dialog({ title, onClose, children, big }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const isClosed = useRef(false);

  /** Tells the app straight away. The browser's own close event can arrive late, or not at all. */
  function close() {
    if (isClosed.current) return;
    isClosed.current = true;
    dialog.current?.close(); // gives focus back to the button that opened it
    onClose();
  }

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  // Drawn at the end of the page, so it doesn't pick up styles from where it was opened.
  return createPortal(
    <dialog
      ref={dialog}
      className={big ? 'big' : ''}
      aria-label={title}
      onCancel={event => {
        if (event.target === dialog.current) close(); // Escape
      }}
      onClose={event => {
        if (event.target === dialog.current) close();
      }}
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
