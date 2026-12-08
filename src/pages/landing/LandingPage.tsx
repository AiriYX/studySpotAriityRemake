import { useRef } from 'react';
import { Brand } from '../../components/Brand';
import { usePlanner } from '../../state/PlannerContext';
import type { LiveSky } from '../../state/useLiveSky';
import { ComingUp } from './ComingUp';
import { DueWall } from './DueWall';
import { Hero } from './Hero';
import { HowItWorks } from './HowItWorks';
import { useUpcoming } from './useUpcoming';

export function LandingPage({ sky }: { sky: LiveSky }) {
  const { user } = usePlanner();
  const { items, isExample } = useUpcoming();
  const comingUp = useRef<HTMLElement>(null);
  const howItWorks = useRef<HTMLElement>(null);
  const dueWall = useRef<HTMLElement>(null);
  const startLink = user ? '#/when' : '#/signin';

  return (
    <div className="landing">
      <Hero
        sky={sky}
        startLink={startLink}
        nextUp={items.find(item => item.isStudy) ?? items[0]}
        onShowComingUp={() => scrollToSection(comingUp.current)}
        onShowHowItWorks={() => scrollToSection(howItWorks.current)}
        onShowDueDates={() => scrollToSection(dueWall.current)}
      />
      <HowItWorks ref={howItWorks} />
      <ComingUp ref={comingUp} items={items} isExample={isExample} />
      <DueWall ref={dueWall} />
      <section className="landing-cta">
        <h2>Your group chat can stop arguing now.</h2>
        <div className="row">
          <a className="btn warm" href={startLink}>
            Plan a session
          </a>
          <a className="btn pale" href="#/focus">
            Open the focus room
          </a>
        </div>
      </section>
      <footer>
        <Brand />
        <span>A student project, made around City College of New York</span>
      </footer>
    </div>
  );
}

const scrollToSection = (section: HTMLElement | null) =>
  section?.scrollIntoView({ behavior: 'smooth' });
