import { useEffect, useState } from 'react';
import { deleteSchedule, loadSchedule, saveSchedule } from '../lib/schedule/schedule';
import type { Schedule } from '../lib/schedule/types';

/** The class schedule saved in this browser. Each account, and the guest, has their own. */
export function useSavedSchedule(userId: string | undefined) {
  const [saved, setSaved] = useState<{ userId?: string; schedule: Schedule | null }>(() => ({
    schedule: loadSchedule(),
  }));

  useEffect(() => setSaved({ userId, schedule: loadSchedule(userId) }), [userId]);

  return {
    // Right after switching accounts, the old account's schedule is still here. Don't show it.
    schedule: saved.userId === userId ? saved.schedule : null,
    keepSchedule(schedule: Schedule) {
      saveSchedule(schedule, userId);
      setSaved({ userId, schedule });
    },
    dropSchedule() {
      deleteSchedule(userId);
      setSaved({ userId, schedule: null });
    },
  };
}
