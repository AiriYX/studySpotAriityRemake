import { Image } from 'lucide-react';
import { useState } from 'react';
import { BuddyTable } from '../../components/buddies/BuddyTable';
import { Cloud } from '../../components/scenery/Cloud';
import { Confetti } from '../../components/scenery/Confetti';
import { FallingWeather } from '../../components/scenery/FallingWeather';
import { Stars } from '../../components/scenery/Stars';
import { WeatherIcon } from '../../components/WeatherIcon';
import { downloadCalendarFile } from '../../lib/calendarFile';
import { dateText, daysUntil, hoursText } from '../../lib/dates';
import { googleMapsUrl } from '../../lib/places';
import { skyAt } from '../../lib/sky';
import { listNames } from '../../lib/text';
import type { Decided, Person } from '../../lib/types';
import { rainOrSnow, sessionWeather, WEATHER_NAMES, type SessionWeather } from '../../lib/weather';
import { usePlanner } from '../../state/PlannerContext';
import { InvitePicture } from './InvitePicture';

const LINES = ['See you there!', 'I’ll bring snacks', 'Window seat is mine', 'We’ve got this'];

/** The celebration page: where, when, who is coming, and ways to share it. */
export function FinalPlan({ decided, skyHour }: { decided: Decided; skyHour: number }) {
  const { plan, forecast, buddyNumber, copyText, reopenVote } = usePlanner();
  const [isInviteOpen, setIsInviteOpen] = useState(false);

  const { spot } = decided;
  const { dark, isNight } = skyAt(skyHour);
  const weather = sessionWeather(forecast, decided);
  const coming = plan.people.filter(person => decided.who.includes(person.id));
  const absent = plan.people.filter(person => !coming.includes(person));
  const buddies = coming.map(buddyNumber);
  const date = dateText(decided.day);
  const time = hoursText(decided);

  function copyForGroupChat() {
    const warning = weather?.wet ? ` ${rainOrSnow(weather)} likely, dress for it.` : '';
    const message = `${plan.group}: ${date}, ${time} at ${spot.name}.${warning} ${googleMapsUrl(spot)}`;
    void copyText(message, 'Message copied. Paste it in your group chat.');
  }

  return (
    <main className="final">
      <Stars dark={dark} />
      {weather?.wet ? (
        <FallingWeather type={weather.snow ? 'snow' : 'rain'} />
      ) : (
        <>
          <Cloud position={1} />
          <Cloud position={2} />
        </>
      )}

      <div className="pitch">
        <h1>{spot.name}</h1>
        <p className="spotname">
          {date}, {time}
        </p>
        <div className="badges">
          <Countdown day={decided.day} />
          {weather && <WeatherBadge weather={weather} isNight={isNight} />}
        </div>
        <p>{attendanceText(coming, absent)}</p>
        <div className="row">
          <button className="btn" onClick={() => downloadCalendarFile(plan.group, decided)}>
            Add to calendar
          </button>
          <button className="btn pale" onClick={() => setIsInviteOpen(true)}>
            <Image size={19} /> Make an invite
          </button>
          <button className="btn pale" onClick={copyForGroupChat}>
            Copy for group chat
          </button>
        </div>
        <div className="row links">
          <a className="text" href="#/focus">
            Open the focus room
          </a>
          <button className="text" onClick={reopenVote}>
            Reopen the vote
          </button>
        </div>
      </div>

      <BuddyTable buddies={buddies} dark={dark} happy lines={LINES} />
      <Confetti />

      {isInviteOpen && (
        <InvitePicture
          invite={{
            title: plan.group,
            place: spot.name,
            date,
            time,
            names: coming.map(person => person.name),
            buddies,
            skyHour,
          }}
          onClose={() => setIsInviteOpen(false)}
        />
      )}
    </main>
  );
}

function Countdown({ day }: { day: string }) {
  const days = daysUntil(day);
  if (days < 0) return null;
  return (
    <p className="away">
      {days === 0 ? 'Today!' : days === 1 ? '1 day to go' : `${days} days to go`}
    </p>
  );
}

function attendanceText(coming: Person[], absent: Person[]) {
  if (!absent.length) return coming.length === 1 ? 'You’re all set.' : 'Everyone can make it.';
  if (!coming.length) return 'Nobody has marked this time as free yet.';
  return `${listNames(coming)} can make it. ${listNames(absent)} can’t.`;
}

/** The forecast for the session itself. Hidden when the day is too far off to predict. */
const WeatherBadge = ({ weather, isNight }: { weather: SessionWeather; isNight: boolean }) => (
  <p className="away forecast">
    <WeatherIcon kind={weather.kind} size={18} isNight={isNight} />
    {weather.temp}° {weather.wet ? `${rainOrSnow(weather)} likely` : WEATHER_NAMES[weather.kind]}
  </p>
);
