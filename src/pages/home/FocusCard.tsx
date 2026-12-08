import { OrangeSlice } from '../../components/scenery/OrangeSlice';
import { readFinishedToday } from '../../lib/finishedToday';

/** A way into the focus room, with how many sessions you've finished today. */
export function FocusCard() {
  const finished = readFinishedToday();
  return (
    <a className="focus-card" href="#/focus">
      <OrangeSlice />
      <h2>{finished ? `${finished} peeled today` : 'Peel a clementine'}</h2>
      <p>
        {finished
          ? 'Got room for one more focus session?'
          : 'Focus for 25 minutes. A slice goes as you do.'}
      </p>
      <span className="btn warm">Start focusing</span>
    </a>
  );
}
