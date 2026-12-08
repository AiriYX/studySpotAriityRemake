import { useRef } from 'react';
import { Brand } from '../../components/Brand';
import type { LiveSky } from '../../state/useLiveSky';
import { Hero } from './Hero';
import { HowItWorks } from './HowItWorks';

export function LandingPage({ sky }: { sky: LiveSky }) {
  const howItWorks = useRef<HTMLElement>(null);
  const startLink = '#/signin';

  return (
    <div className="landing">
      <Hero
        sky={sky}
        startLink={startLink}
        onShowHowItWorks={() => scrollToSection(howItWorks.current)}
      />
      <HowItWorks ref={howItWorks} />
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
        <span>Sprouted at City College 🌱</span>
      </footer>
    </div>
  );
}

const scrollToSection = (section: HTMLElement | null) =>
  section?.scrollIntoView({ behavior: 'smooth' });
