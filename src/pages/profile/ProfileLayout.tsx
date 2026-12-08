import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Brand } from '../../components/Brand';
import { Footer } from '../../components/Footer';
import { ProfileMenu } from '../../components/ProfileMenu';

/** The frame around your own profile and everyone else's. */
export const ProfileLayout = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="app profile-page">
    <header className="profile-header">
      <Brand />
      <ProfileMenu />
    </header>
    <main className="profile-main">
      <a className="profile-back" href="#/when">
        <ArrowLeft size={18} /> Back to planning
      </a>
      <div className="title">
        <h1>{title}</h1>
      </div>
      {children}
    </main>
    <Footer />
  </div>
);
