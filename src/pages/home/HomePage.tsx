import { ArrowRight, CalendarDays, Headphones, House } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Brand } from '../../components/Brand';
import { Footer } from '../../components/Footer';
import { ProfileMenu } from '../../components/ProfileMenu';
import { Buddy } from '../../components/buddies/Buddy';
import { takeDueWallRequest } from '../../lib/due';
import { usePlanner } from '../../state/PlannerContext';
import { ComingUp } from './ComingUp';
import { DueWall } from './DueWall';
import { useUpcoming } from './useUpcoming';

export function HomePage() {
  const { you, buddyNumber } = usePlanner();
  const { items, isExample } = useUpcoming();
  const dueWall = useRef<HTMLElement>(null);

  useEffect(() => {
    if (takeDueWallRequest()) dueWall.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <div className="app home-page">
      <header>
        <Brand />
        <nav aria-label="Main navigation">
          <a href="#/home" aria-current="page">
            <House size={18} /> Home
          </a>
          <a href="#/when">
            <CalendarDays size={18} /> Plan together
          </a>
          <a href="#/focus">
            <Headphones size={18} /> Focus room
          </a>
        </nav>
        <ProfileMenu />
      </header>
      <main className="home-main">
        <section className="home-welcome" aria-labelledby="home-title">
          <div>
            <p className="home-eyebrow">Your seat at the study table</p>
            <h1 id="home-title">Welcome back, {you.name}.</h1>
            <p>Your next class, study session, and deadline. A little less to keep in your head.</p>
            <div className="row">
              <a className="btn" href="#/when">
                Plan a session <ArrowRight size={18} />
              </a>
              <a className="btn pale" href="#/focus">
                Settle in and focus
              </a>
            </div>
          </div>
          <Buddy number={buddyNumber(you)} happy />
        </section>
        <ComingUp items={items} isExample={isExample} />
        <DueWall ref={dueWall} />
      </main>
      <Footer />
    </div>
  );
}
