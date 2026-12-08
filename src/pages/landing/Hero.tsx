import { Brand } from '../../components/Brand';
import { BuddyTable } from '../../components/buddies/BuddyTable';
import { Cloud } from '../../components/scenery/Cloud';
import { FallingWeather } from '../../components/scenery/FallingWeather';
import { Stars } from '../../components/scenery/Stars';
import { SunSlider } from '../../components/scenery/SunSlider';
import { skyAt, skyStyle } from '../../lib/sky';
import type { LiveSky } from '../../state/useLiveSky';

const DAY_LINES = [
  'Who’s free Thursday?',
  'Me, after 4!',
  'Library or café?',
  'Library. Seats left!',
  'Is it going to rain?',
  'Nope, all clear',
  'I’ll bring snacks',
  'See you there!',
];
const NIGHT_LINES = ['Zzz', 'One more chapter', 'Five more minutes', 'Is the library still open?'];

type Props = {
  sky: LiveSky;
  startLink: string;
  onShowHowItWorks: () => void;
};

/** The first screen: the headline under a sky that follows the real one. */
export function Hero(props: Props) {
  const { sky, startLink, onShowHowItWorks } = props;
  const colors = skyAt(sky.hour);
  const { isNight, dark } = colors;

  return (
    <div className={`hero ${isNight ? 'night' : ''}`} style={skyStyle(colors)}>
      <Stars dark={dark} />
      {sky.falling && <FallingWeather type={sky.falling} />}
      <Cloud position={1} />
      <Cloud position={2} />
      <Cloud position={3} />

      <nav>
        <Brand />
        <div>
          <button className="navlink" onClick={onShowHowItWorks}>
            How it works
          </button>
          <a className="navlink" href="#/focus">
            Focus room
          </a>
          <a className="btn pale" href={startLink}>
            Sign in
          </a>
        </div>
      </nav>

      <SunSlider hour={sky.hour} label={sky.label} onChange={sky.dragTo} />

      <div className="pitch">
        <h1>Find a time. Find a table.</h1>
        <p>Plan a study session that fits everyone, at a spot with seats left.</p>
        <div className="row">
          <a className="btn" href={startLink}>
            Plan a session
          </a>
          <button className="btn pale" onClick={onShowHowItWorks}>
            How it works
          </button>
        </div>
      </div>

      <BuddyTable
        buddies={[0, 1, 2, 3]}
        dark={dark}
        sleepy={isNight}
        lines={isNight ? NIGHT_LINES : DAY_LINES}
      />

      <div className="live">
        {sky.label}
        {!sky.isLive && <button onClick={sky.backToNow}>Back to now</button>}
      </div>
    </div>
  );
}
