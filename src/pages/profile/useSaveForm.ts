import { useState } from 'react';
import { errorText } from '../../lib/supabase';

type Status = { isSaving: boolean; isSaved: boolean; error: string };
const IDLE: Status = { isSaving: false, isSaved: false, error: '' };

/** Runs a form's save and keeps track of how it went. */
export function useSaveForm() {
  const [status, setStatus] = useState(IDLE);

  /** Whatever `action` throws is shown as the error. */
  async function save(action: () => Promise<void>) {
    if (status.isSaving) return;
    setStatus({ ...IDLE, isSaving: true });
    try {
      await action();
      setStatus({ ...IDLE, isSaved: true });
    } catch (error) {
      setStatus({ ...IDLE, error: errorText(error) });
    }
  }

  return { ...status, save, clearStatus: () => setStatus(IDLE) };
}
