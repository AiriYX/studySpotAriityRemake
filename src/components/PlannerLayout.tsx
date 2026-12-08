import type { ReactNode } from 'react';
import { skyAt, skyStyle } from '../lib/sky';
import { usePlanner } from '../state/PlannerContext';
import { Footer } from './Footer';
import { InvitationDialog } from './InvitationDialog';
import { PlannerHeader, type Step } from './PlannerHeader';

type Props = {
  step: Step;
  /** Paints the whole page with the sky at this hour. */
  skyHour?: number;
  children: ReactNode;
};

/** The frame around the When, Where and Decide pages. */
export function PlannerLayout({ step, skyHour, children }: Props) {
  const { isShared, backendError } = usePlanner();
  const sky = skyHour === undefined ? null : skyAt(skyHour);
  const skyClass = sky ? `page-go ${sky.isNight ? 'night' : ''}` : '';
  return (
    <div className={`app page-${step} ${skyClass}`} style={sky ? skyStyle(sky) : undefined}>
      <PlannerHeader step={step} />
      {isShared && backendError && (
        <p className="sync-notice" role="alert">
          Sync interrupted: {backendError}
        </p>
      )}
      {!isShared && (
        <p className="sync-notice guest-notice">
          Guest demo — changes stay in this browser.{' '}
          <a href="#/signin">Sign in for shared groups.</a>
        </p>
      )}
      {children}
      {step !== 'where' && <Footer />} {/* the map fills the whole Where page */}
      <InvitationDialog />
    </div>
  );
}
