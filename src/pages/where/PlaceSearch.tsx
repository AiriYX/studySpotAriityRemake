import { MapPin, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Place, PlaceMatch } from '../../lib/places';
import type { LatLng } from '../../lib/types';
import { usePlanner } from '../../state/PlannerContext';
import { MIN_SEARCH_LENGTH, usePlaceSearch } from './usePlaceSearch';

type Props = {
  me: LatLng | null;
  onPick: (place: Place) => Promise<boolean>;
  onPlaceByHand: (name: string) => void;
};

/** Type a place, pick a match, or put an unlisted one on the map by hand. */
export function PlaceSearch({ me, onPick, onPlaceByHand }: Props) {
  const { say } = usePlanner();
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  const query = text.trim();
  const { places, failed } = usePlaceSearch(query, me);

  async function pick(match: PlaceMatch) {
    if (pending) return;
    setPending(true);
    try {
      if (await onPick(await match.load())) setText('');
    } catch {
      say('Couldn’t add that place. Try again.');
    } finally {
      setPending(false);
    }
  }

  function placeByHand() {
    onPlaceByHand(query);
    setText('');
  }

  /** Enter takes the first match. */
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!places || !query) return;
    if (places.length) pick(places[0]);
    else placeByHand();
  }

  return (
    <form className="suggest" onSubmit={submit}>
      <div className="field">
        <Search size={19} />
        <input
          id="suggest"
          aria-label="Suggest a place"
          value={text}
          onChange={event => setText(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Escape') setText('');
          }}
          placeholder="Suggest a café, library, anywhere"
          autoComplete="off"
          maxLength={60}
        />
      </div>
      {query.length >= MIN_SEARCH_LENGTH && (
        <ul aria-label="Matches" aria-live="polite">
          {!places && <li className="note">Searching</li>}
          {failed && <li className="note">Search isn’t available right now.</li>}
          {places?.map(place => (
            <li key={place.key}>
              <button type="button" disabled={pending} onClick={() => pick(place)}>
                <b>{place.name}</b>
                <span>{place.address}</span>
              </button>
            </li>
          ))}
          {places && (
            <li>
              <button type="button" className="own" onClick={placeByHand}>
                <MapPin size={17} /> Place “{query}” on the map myself
              </button>
            </li>
          )}
        </ul>
      )}
    </form>
  );
}
