import { Check } from 'lucide-react';
import { usePlanner } from '../state/PlannerContext';

export function Toast() {
  const { toastMessage } = usePlanner();
  return (
    <div className={`toast ${toastMessage ? 'on' : ''}`} role="status">
      {toastMessage && (
        <>
          <Check size={18} /> {toastMessage}
        </>
      )}
    </div>
  );
}
