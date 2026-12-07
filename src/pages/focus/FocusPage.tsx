import { Brand } from '../../components/Brand';
import { BuddyTable } from '../../components/buddies/BuddyTable';
import { Confetti } from '../../components/scenery/Confetti';
import { OrangeSlice } from '../../components/scenery/OrangeSlice';
import { Stars } from '../../components/scenery/Stars';
import { skyAt, skyStyle } from '../../lib/sky';
import { usePlanner } from '../../state/PlannerContext';
import { SoundPicker } from './SoundPicker';
import { TimerButtons } from './TimerButtons';
import { FOCUS_MINUTES, useFocusTimer } from './useFocusTimer';

const MAX_BUDDIES = 4;
const READY_LINES = ['Ready when you are', 'Pick a sound'];
const FOCUS_LINES = ['You’ve got this', 'Phones down', 'Almost a whole slice', 'Shh, focusing'];
const DONE_LINES = ['You did it!', 'Stretch time', 'Snacks?'];

/** A study timer. The clementine loses a segment for every tenth of the session. */
export function FocusPage({ skyHour }: { skyHour: number }) {
  const { plan } = usePlanner();
  const timer = useFocusTimer();
  const { isDone, isRunning, isBreak, timeText, finishedToday } = timer;
  const sky = skyAt(skyHour);
  const canChangeLength = !isRunning && !isBreak && !isDone;

  return (
    <div className={`focus ${sky.isNight ? 'night' : ''}`} style={skyStyle(sky)}>
      <Stars dark={sky.dark} />
      <nav>
        <Brand />
        <span className="eaten-count">{finishedText(finishedToday)}</span>
        <a className="btn pale" href="#/">
          Leave
        </a>
      </nav>

      <main>
        <h1 className="sr">Focus room</h1>
        <div className="timer">
          <OrangeSlice left={Math.ceil(timer.shareLeft * 10)} />
          <div role="timer" aria-label={`${timeText} left`}>
            <b>{!isDone ? timeText : isBreak ? 'Ready?' : 'Done!'}</b>
          </div>
        </div>
        <div className="row">
          <TimerButtons timer={timer} />
        </div>
        <div className="dials">
          {canChangeLength && (
            <div className="switch" role="group" aria-label="Session length">
              {FOCUS_MINUTES.map(minutes => (
                <button
                  key={minutes}
                  aria-pressed={timer.focusMinutes === minutes}
                  onClick={() => timer.setUpFocus(minutes)}
                >
                  {minutes} min
                </button>
              ))}
            </div>
          )}
          <SoundPicker />
        </div>
      </main>

      <BuddyTable
        buddies={plan.people.map((_, i) => i).slice(0, MAX_BUDDIES)}
        dark={sky.dark}
        happy={isDone}
        mood={isDone ? 'dance' : undefined}
        lines={isDone ? DONE_LINES : isRunning ? FOCUS_LINES : READY_LINES}
      />
      {isDone && !isBreak && <Confetti />}
    </div>
  );
}

function finishedText(count: number) {
  if (!count) return 'Focus room';
  return `${count} clementine${count > 1 ? 's' : ''} finished today`;
}
