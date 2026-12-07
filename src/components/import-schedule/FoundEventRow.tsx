import { friendlyDayText, timeText, twoDigits } from '../../lib/dates';
import type { BusyTime, FoundEvent, WeeklyTime } from '../../lib/schedule/types';

type Props = { event: FoundEvent; onChange: (event: FoundEvent) => void };

/** One class or event found in the file, with everything about it editable. */
export function FoundEventRow({ event, onChange }: Props) {
  return (
    <li className={event.included ? '' : 'off'}>
      <input
        type="checkbox"
        id={`on-${event.id}`}
        aria-label={`Include ${event.title}`}
        checked={event.included}
        onChange={e => onChange({ ...event, included: e.target.checked })}
      />
      <input
        id={`t-${event.id}`}
        aria-label="Name"
        value={event.title}
        maxLength={60}
        onChange={e => onChange({ ...event, title: e.target.value })}
      />
      {event.weekly ? (
        <WeeklyTimeEditor
          id={event.id}
          weekly={event.weekly}
          onChange={weekly => onChange({ ...event, weekly })}
        />
      ) : (
        <p>{datesText(event.dates)}</p>
      )}
    </li>
  );
}

/** "12 times, next Tomorrow at 2 PM" */
function datesText(dates: BusyTime[]) {
  const [next] = dates;
  const count = dates.length > 1 ? `${dates.length} times, next ` : '';
  return `${count}${friendlyDayText(next.day)} at ${timeText(next.from)}`;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

type EditorProps = { id: string; weekly: WeeklyTime; onChange: (weekly: WeeklyTime) => void };

function WeeklyTimeEditor({ id, weekly, onChange }: EditorProps) {
  const { days, from, to } = weekly;
  const toggleDay = (day: number) =>
    onChange({
      ...weekly,
      days: days.includes(day) ? days.filter(other => other !== day) : [...days, day],
    });

  return (
    <div className="weekly">
      <span className="dots">
        {WEEKDAYS.map((name, day) => (
          <button
            type="button"
            key={name}
            aria-label={name}
            aria-pressed={days.includes(day)}
            onClick={() => toggleDay(day)}
          >
            {name[0]}
          </button>
        ))}
      </span>
      <span className="times">
        <TimeInput
          id={`a-${id}`}
          label="Starts"
          minutes={from}
          onChange={minutes => onChange({ ...weekly, from: minutes })}
        />{' '}
        to{' '}
        <TimeInput
          id={`b-${id}`}
          label="Ends"
          minutes={to}
          onChange={minutes => onChange({ ...weekly, to: minutes })}
        />
      </span>
    </div>
  );
}

type TimeInputProps = {
  id: string;
  label: string;
  minutes: number;
  onChange: (minutes: number) => void;
};

const TimeInput = ({ id, label, minutes, onChange }: TimeInputProps) => (
  <input
    id={id}
    type="time"
    required
    aria-label={label}
    value={toInputValue(minutes)}
    onChange={event => {
      if (event.target.value) onChange(fromInputValue(event.target.value));
    }}
  />
);

// Time inputs use text like "14:30". We store minutes after midnight.
const toInputValue = (minutes: number) =>
  `${twoDigits(Math.floor(minutes / 60))}:${twoDigits(minutes % 60)}`;

function fromInputValue(value: string) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}
