import { MapPin, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Place } from '../../lib/places';
import { MIN_SEARCH_LENGTH, usePlaceSearch } from './usePlaceSearch';

type Props = { onPick: (place: Place) => void; onPlaceByHand: (name: string) => void };

/** Type a place, pick a match, or put an unlisted one on the map by hand. */
export function PlaceSearch({ onPick, onPlaceByHand }: Props) {
  const [text, setText] = useState('');
  const query = text.trim();
  const { places, failed } = usePlaceSearch(query);

  function pick(place: Place) {
    onPick(place);
    setText('');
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
      <label htmlFor="suggest">Suggest a place</label>
      <div className="field">
        <Search size={19} />
        <input
          id="suggest"
          value={text}
          onChange={event => setText(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Escape') setText('');
          }}
          placeholder="Café, library, anywhere"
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
              <button type="button" onClick={() => pick(place)}>
                <b>{place.name}</b>
                <span>{place.address || place.kind}</span>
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
