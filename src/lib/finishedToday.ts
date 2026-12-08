// How many focus sessions were finished today. Each one is a "clementine".

import { dayKey } from './dates';
import { readJson, writeJson } from './storage';

const FINISHED_KEY = 'studyspot-eaten';

export function readFinishedToday() {
  const saved = readJson<{ day: string; n: number }>(localStorage, FINISHED_KEY);
  return saved?.day === dayKey(new Date()) ? Number(saved.n) || 0 : 0;
}

export function addFinishedToday() {
  const count = readFinishedToday() + 1;
  writeJson(localStorage, FINISHED_KEY, { day: dayKey(new Date()), n: count });
  return count;
}
