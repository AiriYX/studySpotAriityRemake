import type { Ref } from 'react';
import { CalendarDemo } from './CalendarDemo';
import { VotingDemo } from './VotingDemo';
import { WeatherDemo } from './WeatherDemo';

/** Three panels that each have something to play with. */
export const HowItWorks = ({ ref }: { ref: Ref<HTMLElement> }) => (
  <section className="how" ref={ref} aria-label="How it works">
    <CalendarDemo />
    <VotingDemo />
    <WeatherDemo />
  </section>
);
