import { useState, type FormEvent } from 'react';
import type { LatLng, PlaceKind } from '../../lib/types';
import { usePlanner } from '../../state/PlannerContext';

type Props = { name: string; getMapCenter: () => LatLng | undefined; onDone: () => void };

/** Adds a spot by hand: move the map until the cross is on it, then name it. */
export function NewSpotForm({ name, getMapCenter, onDone }: Props) {
  const { addSpot, say } = usePlanner();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name')).trim();
    const center = getMapCenter();
    if (!name) return;
    if (!center) {
      say('The map hasn’t loaded, so there’s nowhere to drop the pin.');
      return;
    }
    setPending(true);
    try {
      if (
        await addSpot({
          name,
          kind: form.get('kind') as PlaceKind,
          lat: center.lat,
          lng: center.lng,
        })
      )
        onDone();
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form className="add" onSubmit={submit}>
        <label htmlFor="spot-name">Move the map so the cross is on your spot</label>
        <input
          id="spot-name"
          name="name"
          defaultValue={name}
          placeholder="Name of the spot"
          maxLength={60}
          required
        />
        <select id="spot-kind" name="kind" aria-label="Kind of spot">
          <option>Café</option>
          <option>Library</option>
          <option>Outdoors</option>
          <option>Other</option>
        </select>
        <div className="row">
          <button className="btn" disabled={pending}>
            {pending ? 'Adding…' : 'Add'}
          </button>
          <button type="button" className="btn pale" onClick={onDone}>
            Cancel
          </button>
        </div>
      </form>
      <div className="cross" aria-hidden="true" />
    </>
  );
}
