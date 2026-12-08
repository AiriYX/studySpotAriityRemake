import { FIRST_HOUR, LAST_HOUR, MAX_PEOPLE, SESSION_LENGTHS } from './config';
import { isAvatar } from './avatars';
import type { Decided, Person, PlaceKind, Plan, Spot } from './types';

const MAX_SPOTS = 40;
const PLACE_KINDS: PlaceKind[] = ['Library', 'Café', 'Outdoors', 'Other'];
const DAY = /^\d{4}-\d\d-\d\d$/;
const SLOT = /^\d{4}-\d\d-\d\d@\d{1,2}$/;

/**
 * Rebuilds a plan from untrusted data, or returns null if it isn't one.
 * Invite links can come from anyone, so nothing is copied over without a check.
 */
export function checkPlan(data: any): Plan | null {
  try {
    const people: Person[] = data.people.slice(0, MAX_PEOPLE).map(toPerson);
    if (!people.length) return null;

    const spots: Spot[] = data.spots.slice(0, MAX_SPOTS).map(toSpot);
    const personIds = new Set(people.map(person => person.id));
    const isPerson = (id: string) => personIds.has(id);
    const isSlot = (slot: unknown) => typeof slot === 'string' && SLOT.test(slot);

    return {
      group: toText(data.group, 40),
      people,
      spots,
      free: Object.fromEntries(
        people.map(({ id }) => [id, unique((data.free?.[id] ?? []).filter(isSlot))]),
      ),
      votes: Object.fromEntries(
        spots.map(({ id }) => [id, unique((data.votes?.[id] ?? []).filter(isPerson))]),
      ),
      decided: toDecided(data.decided, isPerson),
    };
  } catch {
    return null;
  }
}

const unique = (list: string[]) => [...new Set(list)];

function toText(value: unknown, maxLength = 60) {
  if (typeof value !== 'string' || !value) throw new Error('Expected text');
  return value.slice(0, maxLength);
}

function toNumber(value: unknown, max: number) {
  if (typeof value !== 'number' || !(Math.abs(value) <= max)) throw new Error('Expected a number');
  return value;
}

const toPerson = (person: any): Person => ({
  id: toText(person.id),
  name: toText(person.name, 20),
  ...(isAvatar(person.avatar) ? { avatar: person.avatar } : {}),
  ...(typeof person.bio === 'string' ? { bio: person.bio.slice(0, 300) } : {}),
});

const toSpot = (spot: any): Spot => ({
  id: toText(spot.id),
  name: toText(spot.name),
  kind: PLACE_KINDS.includes(spot.kind) ? spot.kind : 'Other',
  lat: toNumber(spot.lat, 85),
  lng: toNumber(spot.lng, 180),
  custom: !!spot.custom,
});

function toDecided(decided: any, isPerson: (id: string) => boolean): Decided | undefined {
  if (!decided || !DAY.test(decided.day)) return undefined;
  const { day, hour, len } = decided;
  const hourIsOpen = Number.isInteger(hour) && hour >= FIRST_HOUR && hour < LAST_HOUR;
  if (!hourIsOpen || !SESSION_LENGTHS.includes(len)) return undefined;
  return { day, hour, len, spot: toSpot(decided.spot), who: (decided.who ?? []).filter(isPerson) };
}
