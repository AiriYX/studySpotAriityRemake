import type { Person, Plan, Spot } from './types';

/** Places near campus to vote on, so the map is never blank. */
const STARTER_SPOTS: Spot[] = [
  { id: 'cohen', name: 'City College Library', kind: 'Library', lat: 40.8196, lng: -73.95 },
  { id: 'cafeone', name: 'Café One', kind: 'Café', lat: 40.8221, lng: -73.94967 },
  { id: 'grange', name: 'Hamilton Grange Library', kind: 'Library', lat: 40.82571, lng: -73.948 },
  { id: 'bruce', name: 'George Bruce Library', kind: 'Library', lat: 40.81385, lng: -73.95699 },
  { id: 'park', name: 'St. Nicholas Park', kind: 'Outdoors', lat: 40.8172, lng: -73.9486 },
];

/** Just you, with no hours marked and no votes. */
export const newPlan = (you: Person = { id: 'me', name: 'You' }): Plan => ({
  group: 'Study group',
  people: [you],
  spots: STARTER_SPOTS,
  free: {},
  votes: {},
});

// Older versions started everyone in a made-up group with these friends.
const OLD_EXAMPLE_FRIENDS: Person[] = [
  { id: 'jun', name: 'Jun' },
  { id: 'mina', name: 'Mina' },
  { id: 'ari', name: 'Ari' },
];

export const hasOldExampleFriends = (plan: Plan) =>
  plan.people.some(person =>
    OLD_EXAMPLE_FRIENDS.some(friend => friend.id === person.id && friend.name === person.name),
  );
