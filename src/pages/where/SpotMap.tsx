import { useRef } from 'react';
import type { MapEngine } from '../../lib/map/types';
import type { Spot } from '../../lib/types';
import { usePlanner } from '../../state/PlannerContext';
import { NewSpotForm } from './NewSpotForm';
import { useMapEngine } from './useMapEngine';

type Props = { selected?: Spot; newSpotName: string | null; onNewSpotDone: () => void };

/** The map with a pin for every spot. Our pins sit on top, so they look the same on any map. */
export function SpotMap({ selected, newSpotName, onNewSpotDone }: Props) {
  const { plan } = usePlanner();
  const canvas = useRef<HTMLDivElement>(null);
  const { engine, failed } = useMapEngine(canvas, plan.spots, selected);
  const hiddenNames = findHiddenNames(plan.spots, selected, engine);

  return (
    <div className="map">
      <div ref={canvas} className="canvas" />
      <div className="pins">
        {plan.spots.map(spot => {
          const point = engine?.toPixels(spot);
          if (!point) return null;
          const isSelected = spot.id === selected?.id;
          return (
            <div
              key={spot.id}
              className={`at ${hiddenNames.has(spot.id) ? 'crowded' : ''}`}
              style={{
                transform: `translate(${point.x}px,${point.y}px)`,
                zIndex: isSelected ? 2 : 1,
              }}
            >
              <MapPinButton spot={spot} isSelected={isSelected} />
            </div>
          );
        })}
      </div>
      {failed && (
        <p className="mapfail">The map can’t load here. You can still compare spots in the list.</p>
      )}
      <div className="zoom">
        <button aria-label="Zoom in" onClick={() => engine?.zoomBy(1)}>
          +
        </button>
        <button aria-label="Zoom out" onClick={() => engine?.zoomBy(-1)}>
          −
        </button>
      </div>
      {newSpotName !== null && (
        <NewSpotForm
          name={newSpotName}
          getMapCenter={() => engine?.center()}
          onDone={onNewSpotDone}
        />
      )}
    </div>
  );
}

function MapPinButton({ spot, isSelected }: { spot: Spot; isSelected: boolean }) {
  const { choose } = usePlanner();
  return (
    <button
      className={`pin ${isSelected ? 'on' : ''}`}
      aria-label={spot.name}
      onClick={() => choose({ spot: spot.id })}
    >
      <svg viewBox="0 0 80 100" aria-hidden="true">
        <path d="M40 98C16 68 6 54 6 38A34 34 0 0 1 74 38C74 54 64 68 40 98Z" />
        <circle cx="40" cy="38" r="14" fill="#FFFBEF" />
      </svg>
      <span>{spot.name}</span>
    </button>
  );
}

const NAME_WIDTH = 190;
const NAME_HEIGHT = 26;

/** Where pins bunch up, only some keep their name showing. The selected one goes first. */
function findHiddenNames(spots: Spot[], selected: Spot | undefined, engine: MapEngine | null) {
  const selectedFirst = [...spots].sort(
    (a, b) => Number(b.id === selected?.id) - Number(a.id === selected?.id),
  );
  const shown: { x: number; y: number }[] = [];
  const hidden = new Set<string>();
  for (const spot of selectedFirst) {
    const point = engine?.toPixels(spot);
    if (!point) continue;
    const overlaps = shown.some(
      other =>
        Math.abs(other.x - point.x) < NAME_WIDTH && Math.abs(other.y - point.y) < NAME_HEIGHT,
    );
    if (overlaps) hidden.add(spot.id);
    else shown.push(point);
  }
  return hidden;
}
