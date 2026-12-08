import { useState, type FormEvent } from 'react';
import { HOURS, LAST_HOUR } from '../../lib/config';
import { dayKeyFromToday, hourText } from '../../lib/dates';
import { toBusyTimes } from '../../lib/schedule/schedule';
import type { FoundEvent, Schedule } from '../../lib/schedule/types';
import { Dialog } from '../Dialog';
import { FoundEventRow } from './FoundEventRow';

const WEEKS_IN_A_TERM = 8;

/** When classes end, and the hours the student is willing to study between. */
export type ImportSettings = { lastDay: string; start: number; end: number };
export const FIRST_SETTINGS = (): ImportSettings => ({
  lastDay: dayKeyFromToday(WEEKS_IN_A_TERM * 7),
  start: 9,
  end: 21,
});

type Props = {
  found: FoundEvent[];
  onChange: (found: FoundEvent[]) => void;
  settings: ImportSettings;
  onSettingsChange: (settings: ImportSettings) => void;
  onSave: (schedule: Schedule) => Promise<boolean>;
  onClose: () => void;
};

/** "Does this look right?" Fix or untick what we found, then save it. */
export function ReviewSchedule(props: Props) {
  const { found, onChange, settings, onSettingsChange, onSave, onClose } = props;
  const { lastDay, start, end } = settings;
  const [pending, setPending] = useState(false);

  const replace = (changed: FoundEvent) =>
    onChange(found.map(event => (event.id === changed.id ? changed : event)));

  async function save(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    try {
      if (await onSave({ events: toBusyTimes(found, lastDay), start, end })) onClose();
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog big title="Does this look right?" onClose={onClose}>
      <form onSubmit={save}>
        <ul className="found">
          {found.map(event => (
            <FoundEventRow key={event.id} event={event} onChange={replace} />
          ))}
        </ul>
        <div className="window">
          {found.some(event => event.weekly) && (
            <label>
              Classes end{' '}
              <input
                id="until"
                type="date"
                required
                value={lastDay}
                min={dayKeyFromToday(0)}
                onChange={event => {
                  if (event.target.value) {
                    onSettingsChange({ ...settings, lastDay: event.target.value });
                  }
                }}
              />
            </label>
          )}
          <label>
            I can study from{' '}
            <HourSelect
              id="from-hour"
              hours={HOURS}
              value={start}
              onChange={hour =>
                onSettingsChange({ ...settings, start: hour, end: Math.max(hour + 1, end) })
              }
            />
          </label>
          <label>
            until{' '}
            <HourSelect
              id="to-hour"
              hours={[...HOURS.slice(1), LAST_HOUR]}
              value={end}
              onChange={hour =>
                onSettingsChange({ ...settings, start: Math.min(hour - 1, start), end: hour })
              }
            />
          </label>
        </div>
        <div className="row">
          <button className="btn" disabled={pending || !found.some(event => event.included)}>
            {pending ? 'Saving…' : 'Fill in my free hours'}
          </button>
        </div>
        <p className="fine">
          This replaces the hours you’ve marked. Your file stays on this device.
        </p>
      </form>
    </Dialog>
  );
}

type HourSelectProps = {
  id: string;
  hours: number[];
  value: number;
  onChange: (hour: number) => void;
};

const HourSelect = ({ id, hours, value, onChange }: HourSelectProps) => (
  <select id={id} value={value} onChange={event => onChange(Number(event.target.value))}>
    {hours.map(hour => (
      <option key={hour} value={hour}>
        {hourText(hour)}
      </option>
    ))}
  </select>
);
