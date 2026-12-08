import { useMemo, useState } from 'react';
import { Brand } from '../../components/Brand';
import { BuddyTable } from '../../components/buddies/BuddyTable';
import { Confetti } from '../../components/scenery/Confetti';
import { FallingWeather } from '../../components/scenery/FallingWeather';
import { OrangeSlice } from '../../components/scenery/OrangeSlice';
import { Stars } from '../../components/scenery/Stars';
import { Switch } from '../../components/Switch';
import { hourText } from '../../lib/dates';
import { skyAt, skyStyle } from '../../lib/sky';
import { unlockAudio, type Sound } from '../../lib/sound';
import { usePlanner } from '../../state/PlannerContext';
import { SoundPicker } from './SoundPicker';
import { TimerButtons } from './TimerButtons';
import { sessionWindow } from './togetherPhase';
import { FOCUS_MINUTES, useFocusTimer } from './useFocusTimer';

const MAX_BUDDIES = 4;
const TIMER_MODES = [
  { value: 'solo', label: 'Solo' },
  { value: 'together', label: 'Together' },
];
const READY_LINES = ['Ready when you are', 'Pick a sound'];
const FOCUS_LINES = ['You’ve got this', 'Phones down', 'Almost a whole slice', 'Shh, focusing'];
const DONE_LINES = ['You did it!', 'Stretch time', 'Snacks?'];

/** A study timer. The clementine loses a segment for every tenth of the session. */
export function FocusPage({ skyHour }: { skyHour: number }) {
  const { plan, user, buddyNumber } = usePlanner();
  const { decided } = plan;
  const [together, setTogether] = useState(false);
  const [sound, setSound] = useState<Sound>('Off');

  // The group's confirmed session, if there is one. It travels in the invite link.
  const groupSession = useMemo(() => (decided ? sessionWindow(decided) : null), [decided]);
  const canJoin = groupSession !== null && Date.now() < groupSession.endsAt;

  const timer = useFocusTimer(together ? groupSession : null);
  const { isDone, isRunning, isBreak, timeText, finishedToday } = timer;
  const doneText = isBreak ? 'Ready?' : 'Done!';
  const sky = skyAt(skyHour);
  const canChangeLength = !together && !isRunning && !isBreak && !isDone;

  return (
    <div className={`focus ${sky.isNight ? 'night' : ''}`} style={skyStyle(sky)}>
      <Stars dark={sky.dark} />
      {sound === 'Rain' && (
        <>
          <FallingWeather type="rain" />
          <FallingWeather type="rain" />
        </>
      )}
      <nav>
        <Brand />
        <span className="eaten-count">{finishedText(finishedToday)}</span>
        <a className="btn pale" href={user ? '#/home' : '#/'}>
          Leave
        </a>
      </nav>

      <main>
        <h1 className="sr">Focus room</h1>
        <div className="timer">
          <OrangeSlice left={Math.ceil(timer.shareLeft * 10)} />
          <div role="timer" aria-label={`${timeText} ${timer.isWaiting ? 'until start' : 'left'}`}>
            <b>{isDone ? doneText : timeText}</b>
          </div>
        </div>
        <div className="row">
          {together ? (
            <p className="together-note">{togetherNote(timer, decided)}</p>
          ) : (
            <TimerButtons timer={timer} />
          )}
        </div>
        <div className="dials">
          {groupSession && (together || canJoin) && (
            <Switch
              label="Timer mode"
              options={TIMER_MODES}
              value={together ? 'together' : 'solo'}
              onChange={mode => {
                if (mode === 'together') unlockAudio(); // the chime needs a tap before it can ring
                setTogether(mode === 'together');
              }}
            />
          )}
          {canChangeLength && (
            <Switch
              label="Session length"
              options={FOCUS_MINUTES.map(value => ({ value, label: `${value} min` }))}
              value={timer.focusMinutes}
              onChange={timer.setUpFocus}
            />
          )}
          <SoundPicker onChange={setSound} />
        </div>
      </main>

      <BuddyTable
        buddies={plan.people.slice(0, MAX_BUDDIES).map(buddyNumber)}
        dark={sky.dark}
        happy={isDone}
        mood={isDone ? 'dance' : undefined}
        lines={isDone ? DONE_LINES : isRunning ? FOCUS_LINES : READY_LINES}
      />
      {isDone && !isBreak && <Confetti />}
    </div>
  );
}

function togetherNote(
  timer: { isWaiting: boolean; isDone: boolean },
  decided: { hour: number; len: number } | undefined,
) {
  if (!decided) return '';
  if (timer.isWaiting) return `The group session starts at ${hourText(decided.hour)}`;
  if (timer.isDone) return 'The group session is over';
  return `Everyone’s timer is on the same clock until ${hourText((decided.hour + decided.len) % 24)}`;
}

function finishedText(count: number) {
  if (!count) return 'Focus room';
  return `${count} clementine${count > 1 ? 's' : ''} finished today`;
}
