import { MAX_PEOPLE } from './config';
import { samplePlan } from './samplePlan';
import { newId } from './text';
import type { Decided, Person, Plan, Spot } from './types';

// Every way a plan can change. Each function returns a new plan and leaves the old one alone.

const without = (list: string[], item: string) => list.filter(other => other !== item);

/** Marks the given slots free or busy for one person. */
export function markSlots(plan: Plan, personId: string, slots: string[], isFree: boolean): Plan {
  const others = (plan.free[personId] ?? []).filter(slot => !slots.includes(slot));
  return setFreeSlots(plan, personId, isFree ? [...others, ...slots] : others);
}

export const setFreeSlots = (plan: Plan, personId: string, slots: string[]): Plan => ({
  ...plan,
  free: { ...plan.free, [personId]: slots },
});

/** Adds the person's vote, or takes it back if they already voted. */
export function toggleVote(plan: Plan, spotId: string, personId: string): Plan {
  const voters = plan.votes[spotId] ?? [];
  const next = voters.includes(personId) ? without(voters, personId) : [...voters, personId];
  return { ...plan, votes: { ...plan.votes, [spotId]: next } };
}

/** A new spot goes to the top of the list with its first vote. */
export const addSpot = (plan: Plan, spot: Spot, personId: string): Plan => ({
  ...plan,
  spots: [spot, ...plan.spots],
  votes: { ...plan.votes, [spot.id]: [personId] },
});

export function removeSpot(plan: Plan, spotId: string): Plan {
  const { [spotId]: _removed, ...votes } = plan.votes;
  return { ...plan, spots: plan.spots.filter(spot => spot.id !== spotId), votes };
}

/** Keeps the current name when a new one is blank. */
export const renamePeople = (plan: Plan, nameFor: (person: Person) => string): Plan => ({
  ...plan,
  people: plan.people.map(person => ({ ...person, name: nameFor(person) || person.name })),
});

export function addPerson(plan: Plan, name: string): Plan {
  if (!name || plan.people.length >= MAX_PEOPLE) return plan;
  return { ...plan, people: [...plan.people, { id: newId(), name }] };
}

export function removePerson(plan: Plan, personId: string): Plan {
  const { [personId]: _removed, ...free } = plan.free;
  return {
    ...plan,
    free,
    people: plan.people.filter(person => person.id !== personId),
    votes: Object.fromEntries(
      Object.entries(plan.votes).map(([spotId, voters]) => [spotId, without(voters, personId)]),
    ),
    decided: plan.decided && { ...plan.decided, who: without(plan.decided.who, personId) },
  };
}

export const startOver = (you: Person): Plan => ({
  ...samplePlan(),
  people: [you],
  free: {},
  votes: {},
});

export const setDecided = (plan: Plan, decided: Decided | undefined): Plan => ({
  ...plan,
  decided,
});
