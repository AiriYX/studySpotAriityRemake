import { useEffect, useRef, useState } from 'react';
import { isDueSoon } from '../lib/due';
import { usePlanner } from '../state/PlannerContext';
import type { Route } from '../state/useRoute';
import { Clementine } from './Clementine';
import { DuePopout } from './DuePopout';
import { useDraggableCorner, type Corner } from './useDraggableCorner';

const PAGES_WITH_CLEMENTINE: Route[] = ['home', 'when', 'where', 'decide', 'focus', 'profile'];
const POPOUT_ID = 'due-popout';

/** A button in a corner that pops out the due dates. Drag it to move it. */
export function FloatingClementine({ route }: { route: Route }) {
  const { due, user, you, buddyNumber, backendLoading } = usePlanner();
  const [isOpen, setIsOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  // The Where page remembers its own corner, because its panel fills the left side.
  const isWhere = route === 'where';
  const { corner, handlers, endedDrag } = useDraggableCorner(
    isWhere ? 'studyspot-clementine-where' : 'studyspot-clementine',
    isWhere ? whereCorner() : 'bottom-left',
    () => setIsOpen(false),
  );
  const place = `at-${corner} ${isWhere ? 'on-where' : ''}`;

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

  if (backendLoading || !user || !PAGES_WITH_CLEMENTINE.includes(route)) return null;

  const total = due.upcoming.length;
  const soon = due.upcoming.filter(isDueSoon).length;
  return (
    <>
      <button
        ref={button}
        className={`clementine ${place}`}
        title="Due dates. Drag to move."
        {...handlers}
        aria-label={total ? `Due dates, ${total} coming up, ${soon} due soon` : 'Due dates'}
        aria-expanded={isOpen}
        aria-controls={isOpen ? POPOUT_ID : undefined}
        onClick={() => {
          if (!endedDrag()) setIsOpen(!isOpen);
        }}
      >
        <Clementine number={buddyNumber(you)} />
        {total > 0 && <span className={`clementine-count ${soon ? 'urgent' : ''}`}>{total}</span>}
      </button>
      {isOpen && (
        <DuePopout id={POPOUT_ID} place={place} isHome={route === 'home'} onClose={close} />
      )}
    </>
  );
}

/** On the Where page, start clear of the panel: right of it, or over the map on phones. */
function whereCorner(): Corner {
  return matchMedia('(max-width: 740px)').matches ? 'top-left' : 'bottom-right';
}
