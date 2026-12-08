import { ArrowLeft, Check, Dices } from 'lucide-react';
import type { Plan, Spot } from '../../lib/types';
import { countVotes, rankSpots, spotsInFirstPlace } from '../../lib/votes';
import { usePlanner } from '../../state/PlannerContext';
import { useSession } from '../../state/useSession';
import { VoteBar } from './VoteBar';

/** The vote count, a way to break ties, and the button that makes it final. */
export function VoteResults() {
  const { plan, tieBreakerId, breakTieWith, confirmSession } = usePlanner();
  const { session, hasTime, sessionText, peopleFree } = useSession();

  const leaders = spotsInFirstPlace(plan);
  const isTie = leaders.length > 1;
  const winner = isTie ? leaders.find(spot => spot.id === tieBreakerId) : leaders[0];
  const spotsWithVotes = rankSpots(plan).filter(spot => countVotes(plan, spot) > 0);

  function pickForUs() {
    const others = leaders.filter(spot => spot.id !== tieBreakerId);
    breakTieWith(others[Math.floor(Math.random() * others.length)].id);
  }

  return (
    <main className="tally">
      <h1>{headline(leaders, winner)}</h1>
      <p>{nextStep(plan, leaders, hasTime ? sessionText : null)}</p>
      {leaders.length > 0 && (
        <ol>
          {spotsWithVotes.map(spot => (
            <VoteBar
              key={spot.id}
              spot={spot}
              session={session}
              mostVotes={countVotes(plan, leaders[0])}
              isWinner={spot === winner}
              canBreakTie={isTie && leaders.includes(spot)}
              onPick={() => breakTieWith(spot.id)}
            />
          ))}
        </ol>
      )}
      <div className="row">
        {winner && !hasTime && (
          <a className="btn" href="#/when">
            Pick a time
          </a>
        )}
        {winner && hasTime && (
          <button
            className="btn"
            onClick={() =>
              confirmSession({
                ...session,
                spot: winner,
                who: peopleFree.map(person => person.id),
              })
            }
          >
            <Check size={19} /> Confirm {winner.name}
          </button>
        )}
        {isTie && (
          <button className="btn pale" onClick={pickForUs}>
            <Dices size={19} /> Pick for us
          </button>
        )}
        <a className="btn pale" href="#/where">
          <ArrowLeft size={18} /> Back to places
        </a>
      </div>
    </main>
  );
}

function headline(leaders: Spot[], winner: Spot | undefined) {
  if (!leaders.length) return 'No votes yet';
  if (!winner) return `It’s a ${leaders.length}-way tie`;
  return leaders.length > 1 ? `${winner.name} breaks the tie` : `${winner.name} is in the lead`;
}

function nextStep(plan: Plan, leaders: Spot[], sessionText: string | null) {
  if (!plan.spots.length) return 'Go back and type in a place you’d like to study.';
  if (!leaders.length) return 'Go back and tap a heart on the places you like.';
  if (leaders.length > 1) return 'Tap one of the tied places, or leave it to luck.';
  if (!sessionText) return 'Mark when you’re free, then you can make it final.';
  return `For ${sessionText}. Confirm to make it final.`;
}
