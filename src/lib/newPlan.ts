import type { Person, Plan } from './types';
import { countVotes } from './votes';

/** Just you, with no hours marked and no places. */
export const newPlan = (you: Person = { id: 'me', name: 'You' }): Plan => ({
  group: 'Study group',
  people: [you],
  spots: [],
  free: {},
  votes: {},
});

// Older guest plans, and groups made by the database, come with these places near campus.
const STARTER_SPOT_IDS = ['cohen', 'cafeone', 'grange', 'bruce', 'park'];

/** Everyone builds their own list, so ready-made places only show if somebody voted for them. */
export const withoutStarterSpots = (plan: Plan): Plan => ({
  ...plan,
  spots: plan.spots.filter(
    spot => spot.custom || !STARTER_SPOT_IDS.includes(spot.id) || countVotes(plan, spot) > 0,
  ),
});

// Older versions started everyone as "kim", in a made-up group with sample hours and these friends.
const OLD_EXAMPLE_YOU = 'kim';
const OLD_EXAMPLE_FRIENDS: Person[] = [
  { id: 'jun', name: 'Jun' },
  { id: 'mina', name: 'Mina' },
  { id: 'ari', name: 'Ari' },
];

/** True even if the made-up friends were removed, since the sample hours stayed behind. */
export const isOldExample = (plan: Plan) =>
  plan.people.some(
    person =>
      person.id === OLD_EXAMPLE_YOU ||
      OLD_EXAMPLE_FRIENDS.some(friend => friend.id === person.id && friend.name === person.name),
  );
