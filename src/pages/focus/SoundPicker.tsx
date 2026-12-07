import { useEffect, useState } from 'react';
import { playSound, SOUNDS, type Sound } from '../../lib/sound';

/** Background sound. It stops when you leave the page. */
export function SoundPicker() {
  const [current, setCurrent] = useState<Sound>('Off');

  useEffect(() => () => playSound('Off'), []);

  function choose(sound: Sound) {
    setCurrent(sound);
    playSound(sound);
  }

  return (
    <div className="switch" role="group" aria-label="Background sound">
      {SOUNDS.map(sound => (
        <button key={sound} aria-pressed={current === sound} onClick={() => choose(sound)}>
          {sound === 'Off' ? 'No sound' : sound}
        </button>
      ))}
    </div>
  );
}
