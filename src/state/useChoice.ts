import { useEffect, useState } from 'react';
import { readJson, writeJson } from '../lib/storage';
import type { StartTime } from '../lib/types';

const CHOICE_KEY = 'studyspot-choice';

/** What this visitor is looking at. It isn't shared with the group. */
type Choice = {
  /** Null means "use the best time". */
  time: StartTime | null;
  /** A spot id. Null means "use the spot with the most votes". */
  spot: string | null;
  len: number;
  /** 0 for the next 7 days, 1 for the week after. */
  week: number;
};
const FIRST_CHOICE: Choice = { time: null, spot: null, len: 2, week: 0 };

/** Each group starts from a fresh choice. */
export function useChoice(groupId: string) {
  const [choice, setChoice] = useState(
    () => readJson<Choice>(sessionStorage, CHOICE_KEY) ?? FIRST_CHOICE,
  );

  useEffect(() => setChoice(FIRST_CHOICE), [groupId]);

  function choose(change: Partial<Choice>) {
    setChoice(current => {
      const next = { ...current, ...change };
      writeJson(sessionStorage, CHOICE_KEY, next);
      return next;
    });
  }

  return { choice, choose };
}
