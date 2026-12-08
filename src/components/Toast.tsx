import { Check } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { usePlanner } from '../state/PlannerContext';

/** Shown as a popover, because anything else would be hidden behind an open pop-up window. */
export function Toast() {
  const { toastMessage } = usePlanner();
  const toast = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (toastMessage) toast.current?.showPopover?.();
  }, [toastMessage]);

  return (
    <div role="status">
      {toastMessage && (
        // A new key puts each message on top of windows opened since the last one.
        <div key={toastMessage} ref={toast} className="toast" popover="manual">
          <Check size={18} /> {toastMessage}
        </div>
      )}
    </div>
  );
}
