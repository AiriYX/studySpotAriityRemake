import { HOURS } from './config';
import { dayKeyFromToday, slotKey } from './dates';
import type { Plan, Spot } from './types';

const SPOTS: Spot[] = [
  { id: 'cohen', name: 'City College Library', kind: 'Library', lat: 40.8196, lng: -73.95 },
  { id: 'cafeone', name: 'Café One', kind: 'Café', lat: 40.8221, lng: -73.94967 },
  { id: 'grange', name: 'Hamilton Grange Library', kind: 'Library', lat: 40.82571, lng: -73.948 },
  { id: 'bruce', name: 'George Bruce Library', kind: 'Library', lat: 40.81385, lng: -73.95699 },
  { id: 'park', name: 'St. Nicholas Park', kind: 'Outdoors', lat: 40.8172, lng: -73.9486 },
];

type FreeBlock = [daysFromToday: number, fromHour: number, toHour: number];

// prettier-ignore
const FREE_BLOCKS: Record<string, FreeBlock[]> = {
  kim: [[0, 18, 21], [1, 10, 13], [2, 15, 19], [3, 14, 19], [4, 12, 16], [5, 10, 15], [6, 13, 18], [7, 13, 18], [8, 10, 12], [9, 16, 20], [11, 11, 15], [12, 12, 17]],
  jun: [[0, 17, 20], [1, 11, 15], [2, 17, 21], [3, 16, 21], [4, 10, 14], [5, 11, 14], [6, 15, 20], [7, 14, 19], [8, 10, 14], [9, 17, 21], [11, 12, 16], [12, 14, 18]],
  mina: [[0, 18, 22], [1, 9, 12], [2, 12, 18], [3, 15, 18], [4, 13, 18], [5, 11, 17], [6, 10, 14], [7, 12, 17], [8, 15, 19], [9, 17, 19], [11, 9, 13], [12, 13, 16]],
  ari: [[1, 17, 21], [2, 9, 12], [3, 16, 20], [4, 9, 12], [5, 12, 18], [6, 15, 19], [7, 14, 17], [8, 11, 14], [9, 12, 18], [11, 16, 20], [12, 14, 19]],
};

function slotsInBlock([days, from, to]: FreeBlock) {
  return HOURS.filter(hour => hour >= from && hour < to).map(hour =>
    slotKey(dayKeyFromToday(days), hour),
  );
}

/** An example group, laid out relative to today so it never goes stale. */
export function samplePlan(): Plan {
  return {
    group: 'Finals prep',
    sample: true,
    people: [
      { id: 'kim', name: 'Kim' },
      { id: 'jun', name: 'Jun' },
      { id: 'mina', name: 'Mina' },
      { id: 'ari', name: 'Ari' },
    ],
    spots: SPOTS,
    free: Object.fromEntries(
      Object.entries(FREE_BLOCKS).map(([id, blocks]) => [id, blocks.flatMap(slotsInBlock)]),
    ),
    votes: { cohen: ['jun', 'ari'], cafeone: ['mina'], park: [] },
  };
}
