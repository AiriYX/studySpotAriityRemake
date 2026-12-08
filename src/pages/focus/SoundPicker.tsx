import { Volume1, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getSoundVolume, playSound, setSoundVolume, SOUNDS, type Sound } from '../../lib/sound';

/** Background sound, with a volume control. It stops when you leave the page. */
export function SoundPicker({ onChange }: { onChange?: (sound: Sound) => void }) {
  const [current, setCurrent] = useState<Sound>('Off');
  const [volume, setVolume] = useState(getSoundVolume);
  /** Where the slider goes back to when you unmute. */
  const volumeBeforeMute = useRef(getSoundVolume() || 0.6);

  useEffect(() => () => playSound('Off'), []);

  function choose(sound: Sound) {
    setCurrent(sound);
    playSound(sound);
    onChange?.(sound);
  }

  function changeVolume(next: number) {
    setVolume(next);
    setSoundVolume(next);
    if (next > 0) volumeBeforeMute.current = next;
  }

  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <>
      <div className="switch" role="group" aria-label="Background sound">
        {SOUNDS.map(sound => (
          <button key={sound} aria-pressed={current === sound} onClick={() => choose(sound)}>
            {sound === 'Off' ? 'No sound' : sound}
          </button>
        ))}
      </div>
      {current !== 'Off' && (
        <div className="volume">
          <button
            aria-label={volume === 0 ? 'Unmute sound' : 'Mute sound'}
            onClick={() => changeVolume(volume > 0 ? 0 : volumeBeforeMute.current)}
          >
            <VolumeIcon size={20} />
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(volume * 100)}
            aria-label="Sound volume"
            onChange={event => changeVolume(Number(event.target.value) / 100)}
          />
        </div>
      )}
    </>
  );
}
