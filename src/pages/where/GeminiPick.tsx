import { Plus, Sparkles } from 'lucide-react';
import { useRef, useState } from 'react';
import { askGemini, problemText, type GeminiPick as Pick } from '../../lib/geminiPick';
import { isSamePlace, type Place } from '../../lib/places';
import type { LatLng } from '../../lib/types';
import { rainOrSnow } from '../../lib/weather';
import { usePlanner } from '../../state/PlannerContext';
import { useSession } from '../../state/useSession';

/** One study spot near you, chosen by Gemini for the time you picked. */
export function GeminiPick({ me }: { me: LatLng | null }) {
  const { plan, suggestPlace } = usePlanner();
  const { hasTime, sessionText, weather } = useSession();
  const [pick, setPick] = useState<Pick | null>(null);
  const [problem, setProblem] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isNearMe, setIsNearMe] = useState(true);
  const alreadyShown = useRef(new Set<string>());

  async function ask() {
    setIsBusy(true);
    setProblem('');
    try {
      setIsNearMe(!!me);
      const next = await askGemini(me, describeSession(), isTaken);
      alreadyShown.current.add(next.place.key);
      setPick(next);
    } catch (error) {
      setProblem(problemText(error));
      alreadyShown.current.clear(); // so trying again can start from the top
    } finally {
      setIsBusy(false);
    }
  }

  const isTaken = (place: Place) =>
    alreadyShown.current.has(place.key) || plan.spots.some(spot => isSamePlace(spot, place));

  function describeSession() {
    const people = plan.people.length === 1 ? '1 person' : `${plan.people.length} people`;
    if (!hasTime) return `${people}, no time chosen yet`;
    const sky = !weather ? '' : weather.wet ? `, ${rainOrSnow(weather)} likely` : ', dry';
    return `${people}, ${sessionText}${sky}`;
  }

  async function add(place: Place) {
    setIsBusy(true);
    try {
      if (await suggestPlace(place)) setPick(null);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <section className="gemini" aria-labelledby="gemini-title" aria-busy={isBusy}>
      <h2 id="gemini-title">
        <Sparkles size={17} /> Gemini’s pick
      </h2>
      <div aria-live="polite">
        {isBusy && !pick ? (
          <p>Looking around {me ? 'you' : 'campus'}…</p>
        ) : problem ? (
          <p>{problem}</p>
        ) : pick ? (
          <>
            <b>{pick.place.name}</b>
            <small>{[pick.place.address, pick.walk].filter(Boolean).join(', ')}</small>
            <p>{pick.reason}</p>
            <small>
              {!isNearMe && 'Your location is off, so this is near campus. '}
              Check the hours before you go.
            </small>
          </>
        ) : (
          <p>
            A study spot near {me ? 'you' : 'campus'}
            {hasTime && `, chosen for ${sessionText}`}.
          </p>
        )}
      </div>
      <div className="row">
        {pick && !problem && (
          <button className="btn" disabled={isBusy} onClick={() => add(pick.place)}>
            <Plus size={16} /> Add and vote
          </button>
        )}
        <button className="btn pale" disabled={isBusy} onClick={ask}>
          {isBusy ? 'One moment…' : problem ? 'Try again' : pick ? 'Another one' : 'Ask Gemini'}
        </button>
      </div>
    </section>
  );
}
