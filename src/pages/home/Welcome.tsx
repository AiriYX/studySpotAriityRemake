import { ArrowRight } from 'lucide-react';
import { BuddyTable } from '../../components/buddies/BuddyTable';
import { Cloud } from '../../components/scenery/Cloud';
import { FallingWeather } from '../../components/scenery/FallingWeather';
import { Stars } from '../../components/scenery/Stars';
import { friendlyDayText, timeText } from '../../lib/dates';
import { isDueSoon, timeLeftText, type DueItem } from '../../lib/due';
import { skyAt, skyStyle } from '../../lib/sky';
import { usePlanner } from '../../state/PlannerContext';
import type { LiveSky } from '../../state/useLiveSky';
import { HomeHeader } from './HomeHeader';
import { nextSession, type WeekEvent } from './useWeek';
import { WeatherNow } from './WeatherNow';

/** Hello, what's next, and your group at their table under the live sky. */
export function Welcome({ sky }: { sky: LiveSky }) {
  const { plan, you, due, buddyNumber } = usePlanner();
  const session = nextSession(plan);
  const colors = skyAt(sky.hour);
  const { dark, isNight } = colors;

  return (
    <div className={`home-top page-go ${isNight ? 'night' : ''}`} style={skyStyle(colors)}>
      <Stars dark={dark} />
      {sky.falling ? <FallingWeather type={sky.falling} /> : <Cloud position={1} />}
      <HomeHeader />
      <section className="home-welcome" aria-labelledby="home-title">
        <div className="home-hello">
          <WeatherNow weather={sky.weatherNow} isNight={isNight} />
          <h1 id="home-title">
            {greeting()}
            {you.name !== 'You' && `, ${you.name}`}
          </h1>
          <p>{session ? sessionText(session) : 'Who’s saving you a seat this week?'}</p>
          <a className="btn" href={session ? '#/decide' : '#/when'}>
            {session ? 'See the plan' : 'Plan a session'} <ArrowRight size={18} />
          </a>
        </div>
        <BuddyTable
          buddies={plan.people.map(buddyNumber)}
          lines={tableTalk(session, due.upcoming.find(isDueSoon))}
          dark={dark}
          sleepy={isNight && plan.people.length > 1}
        />
      </section>
    </div>
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return 'Up late';
  if (hour < 12) return 'Good morning';
  return hour < 18 ? 'Good afternoon' : 'Good evening';
}

const sessionText = ({ day, from, place }: WeekEvent) =>
  `Next session: ${friendlyDayText(day)} at ${timeText(from)}, ${place}.`;

const tableTalk = (session: WeekEvent | null, due?: DueItem) => [
  session ? 'See you there!' : 'When are we studying?',
  due ? `${due.kind}: ${timeLeftText(due.day).toLowerCase()}` : 'I saved you a seat',
];
