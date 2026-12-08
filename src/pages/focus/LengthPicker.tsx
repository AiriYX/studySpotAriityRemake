import { useState } from 'react';
import { FOCUS_MINUTES } from './useFocusTimer';

const SHORTEST = 5;
const LONGEST = 120;
const STEP = 5;

type Props = { minutes: number; onChange: (minutes: number) => void };

/** The usual session lengths, or your own with a slider. */
export function LengthPicker({ minutes, onChange }: Props) {
  const [isCustom, setIsCustom] = useState(!FOCUS_MINUTES.includes(minutes));

  return (
    <>
      <div className="switch" role="group" aria-label="Session length">
        {FOCUS_MINUTES.map(preset => (
          <button
            key={preset}
            aria-pressed={!isCustom && minutes === preset}
            onClick={() => {
              setIsCustom(false);
              onChange(preset);
            }}
          >
            {preset} min
          </button>
        ))}
        <button aria-pressed={isCustom} onClick={() => setIsCustom(true)}>
          Custom
        </button>
      </div>
      {isCustom && (
        <div className="custom-row">
          <label className="custom-length">
            <input
              type="range"
              min={SHORTEST}
              max={LONGEST}
              step={STEP}
              value={minutes}
              aria-label="Minutes"
              onChange={e => onChange(Number(e.target.value))}
            />
            <output>{minutes} min</output>
          </label>
        </div>
      )}
    </>
  );
}
