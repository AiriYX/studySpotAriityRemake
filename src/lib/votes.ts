import type { Plan, Spot } from './types';

export const countVotes = (plan: Plan, spot: Spot) => plan.votes[spot.id]?.length ?? 0;

export const votersFor = (plan: Plan, spot: Spot) =>
  plan.people.filter(person => plan.votes[spot.id]?.includes(person.id));

/** Most votes first. */
export const rankSpots = (plan: Plan) =>
  [...plan.spots].sort((a, b) => countVotes(plan, b) - countVotes(plan, a));

/** Every spot that shares first place. Empty until someone votes. */
export function spotsInFirstPlace(plan: Plan) {
  const ranked = rankSpots(plan);
  const mostVotes = ranked.length ? countVotes(plan, ranked[0]) : 0;
  return mostVotes ? ranked.filter(spot => countVotes(plan, spot) === mostVotes) : [];
}
