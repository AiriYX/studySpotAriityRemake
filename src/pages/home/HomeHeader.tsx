import { CalendarDays, Headphones, House } from 'lucide-react';
import { Brand } from '../../components/Brand';
import { ProfileMenu } from '../../components/ProfileMenu';

export const HomeHeader = () => (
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
);
