import { useEffect, useRef, useState } from 'react';
import { usePlanner } from '../../state/PlannerContext';
import { useSession } from '../../state/useSession';
import { GeminiPick } from './GeminiPick';
import { PlaceSearch } from './PlaceSearch';
import { SpotList } from './SpotList';
import { SpotMap } from './SpotMap';
import { WeatherWarning } from './WeatherWarning';
import { WherePanel } from './WherePanel';

/** Step 2: a full-page map, with a panel on top for suggesting places and voting. */
export function WherePage() {
  const { plan, me, findMe, followMe, suggestPlace } = usePlanner();
  const { session, spot } = useSession();
  const panel = useRef<HTMLElement>(null);
  /** The name of a spot being placed on the map by hand, or null when there isn't one. */
  const [newSpotName, setNewSpotName] = useState<string | null>(null);

  useEffect(followMe, []);

  return (
    <main className="where">
      <SpotMap
        selected={spot}
        me={me}
        onFindMe={findMe}
        panel={panel}
        newSpotName={newSpotName}
        onNewSpotDone={() => setNewSpotName(null)}
      />
      <WherePanel ref={panel} isHidden={newSpotName !== null}>
        <PlaceSearch me={me} onPick={suggestPlace} onPlaceByHand={setNewSpotName} />
        <WeatherWarning />
        <SpotList session={session} selected={spot} me={me} />
        <GeminiPick me={me} />
        {plan.spots.length > 0 && (
          <p className="fine">
            Walking times start from {me ? 'where you are' : 'City College'}. Seat levels are sample
            estimates.
          </p>
        )}
      </WherePanel>
    </main>
  );
}
