import { useEffect, useRef } from 'react';
import { Footer } from '../../components/Footer';
import { takeDueWallRequest } from '../../lib/due';
import type { LiveSky } from '../../state/useLiveSky';
import { DueWall } from './DueWall';
import { FocusCard } from './FocusCard';
import { WeekTable } from './WeekTable';
import { Welcome } from './Welcome';

/** The signed-in home page: your group at their table, with your week laid out on it. */
export function HomePage({ sky }: { sky: LiveSky }) {
  const dueWall = useRef<HTMLElement>(null);

  useEffect(() => {
    if (takeDueWallRequest()) dueWall.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <div className="app home-page">
      <Welcome sky={sky} />
      <WeekTable />
      <main className="home-main">
        <DueWall ref={dueWall} />
        <FocusCard />
      </main>
      <Footer />
    </div>
  );
}
