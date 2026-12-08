import { ExternalLink, Heart, Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { BuddyRow } from '../../components/buddies/BuddyRow';
import { googleMapsUrl, walkText } from '../../lib/places';
import { seatsTaken, seatsText } from '../../lib/seats';
import { listNames } from '../../lib/text';
import type { LatLng, Session, Spot } from '../../lib/types';
import { countVotes, votersFor } from '../../lib/votes';
import { rainOrSnow, sessionWeather } from '../../lib/weather';
import { usePlanner } from '../../state/PlannerContext';

type ListProps = { session: Session; selected?: Spot; me: LatLng | null };

export function SpotList({ session, selected, me }: ListProps) {
  const { plan } = usePlanner();
  if (!plan.spots.length) {
    return (
      <div className="no-spots">
        <b>No places yet</b>
        <p>Type one above to start your list. Everything you add stays here to vote on.</p>
      </div>
    );
  }
  return (
    <ul className="spots">
      {plan.spots.map(spot => (
        <SpotRow
          key={spot.id}
          spot={spot}
          session={session}
          isSelected={spot.id === selected?.id}
          me={me}
        />
      ))}
    </ul>
  );
}

type RowProps = { spot: Spot; session: Session; isSelected: boolean; me: LatLng | null };

/** One place: how full it gets, how far it is and who voted for it. */
function SpotRow({ spot, session, isSelected, me }: RowProps) {
  const { plan, actor, forecast, choose, toggleVote, removeSpot } = usePlanner();
  const taken = seatsTaken(spot, session);
  const weather = sessionWeather(forecast, session);
  const voters = votersFor(plan, spot);
  const hasVoted = voters.includes(actor);

  // Tapping a pin on the map brings its row into view.
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (isSelected) row.current?.scrollIntoView({ block: 'nearest' });
  }, [isSelected]);

  const details =
    spot.kind === 'Outdoors' && weather?.wet
      ? `Outdoors, ${rainOrSnow(weather).toLowerCase()} likely`
      : `${seatsText(taken)}, ${walkText(spot, me)}`;

  return (
    <li ref={row} className={isSelected ? 'on' : ''}>
      <button className="name" aria-pressed={isSelected} onClick={() => choose({ spot: spot.id })}>
        <b>{spot.name}</b>
        <span>{details}</span>
        <i className="meter">
          <i style={{ width: `${taken}%` }} />
        </i>
      </button>
      <button
        className="vote"
        aria-pressed={hasVoted}
        aria-label={`Vote for ${spot.name}, ${countVotes(plan, spot)} so far`}
        onClick={() => toggleVote(spot)}
      >
        <Heart key={String(hasVoted)} size={18} />
        {countVotes(plan, spot)}
      </button>
      {voters.length > 0 && (
        <div className="backers">
          <BuddyRow people={voters} />
          <span>{listNames(voters)}</span>
        </div>
      )}
      {isSelected && (
        <div className="more">
          <a href={googleMapsUrl(spot)} target="_blank" rel="noreferrer">
            Google Maps <ExternalLink size={14} />
          </a>
          <button onClick={() => removeSpot(spot)}>
            <Trash2 size={14} /> Remove
          </button>
        </div>
      )}
    </li>
  );
}
