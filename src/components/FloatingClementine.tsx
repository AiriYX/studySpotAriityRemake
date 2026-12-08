import { useEffect, useRef, useState } from 'react';
import { isDueSoon } from '../lib/due';
import { usePlanner } from '../state/PlannerContext';
import type { Route } from '../state/useRoute';
import { Clementine } from './Clementine';
import { DuePopout } from './DuePopout';

// The home page already has the countdown wall, so it isn't listed.
const PAGES_WITH_CLEMENTINE: Route[] = ['when', 'where', 'decide', 'focus'];
const POPOUT_ID = 'due-popout';

/** A button in the corner that pops out the due dates while you're on other pages. */
export function FloatingClementine({ route }: { route: Route }) {
  const { due, user, backendLoading } = usePlanner();
  const [isOpen, setIsOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  // Moving to another page closes it.
  useEffect(() => setIsOpen(false), [route]);

  function close() {
    setIsOpen(false);
    button.current?.focus();
  }

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    addEventListener('keydown', closeOnEscape);
    return () => removeEventListener('keydown', closeOnEscape);
  }, [isOpen]);

  // Signed out visitors get the sign in screen everywhere here except the focus room.
  const isSigningIn = !user && route !== 'focus';
  if (backendLoading || isSigningIn || !PAGES_WITH_CLEMENTINE.includes(route)) return null;

  const soon = due.upcoming.filter(isDueSoon).length;
  return (
    <>
      <button
        ref={button}
        className="clementine"
        aria-label={soon ? `Due dates, ${soon} due soon` : 'Due dates'}
        aria-expanded={isOpen}
        aria-controls={isOpen ? POPOUT_ID : undefined}
        onClick={() => setIsOpen(!isOpen)}
      >
        <Clementine />
        {soon > 0 && <span className="clementine-count">{soon}</span>}
      </button>
      {isOpen && <DuePopout id={POPOUT_ID} onClose={close} />}
    </>
  );
}
