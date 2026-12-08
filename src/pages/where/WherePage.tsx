import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { PersonPicker } from '../../components/PersonPicker';
import { usePlanner } from '../../state/PlannerContext';
import { useSession } from '../../state/useSession';
import { PlaceSearch } from './PlaceSearch';
import { SpotList } from './SpotList';
import { SpotMap } from './SpotMap';
import { WeatherWarning } from './WeatherWarning';

/** Step 2: suggest places and vote. */
export function WherePage() {
  const { suggestPlace } = usePlanner();
  const { session, hasTime, sessionText, spot } = useSession();
  /** The name of a spot being placed on the map by hand, or null when there isn't one. */
  const [newSpotName, setNewSpotName] = useState<string | null>(null);

  return (
    <main>
      <div className="title">
        <h1>Where should you meet?</h1>
        <a className="btn pale" href="#/when">
          <ArrowLeft size={18} /> {hasTime ? sessionText : 'Pick a time'}
        </a>
      </div>
      <div className="two">
        <section className="card mapcard" aria-label="Map">
          <SpotMap
            selected={spot}
            newSpotName={newSpotName}
            onNewSpotDone={() => setNewSpotName(null)}
          />
        </section>
        <aside>
          <PlaceSearch onPick={suggestPlace} onPlaceByHand={setNewSpotName} />
          <WeatherWarning />
          <SpotList session={session} selected={spot} />
          <label className="voter">
            Voting as <PersonPicker />
          </label>
          <a className="btn wide" href="#/decide">
            See the votes <ArrowRight size={19} />
          </a>
          <p className="fine">Seat levels are sample estimates.</p>
        </aside>
      </div>
    </main>
  );
}
