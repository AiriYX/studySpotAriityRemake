import { ChevronDown, House, LogOut, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { usePlanner } from '../state/PlannerContext';
import { profileLink } from '../state/useRoute';
import { Buddy } from './buddies/Buddy';

export function ProfileMenu() {
  const { you, buddyNumber, signOut } = usePlanner();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const close = () => setOpen(false);
    addEventListener('pointerdown', closeOutside);
    addEventListener('hashchange', close);
    return () => {
      removeEventListener('pointerdown', closeOutside);
      removeEventListener('hashchange', close);
    };
  }, [open]);

  return (
    <div
      className="profile-menu"
      ref={root}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        className="profile-trigger"
        aria-expanded={open}
        aria-controls="profile-dropdown"
        aria-label={`Account for ${you.name}`}
        onClick={() => setOpen(value => !value)}
      >
        <Buddy number={buddyNumber(you)} />
        <span>{you.name}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="profile-dropdown" id="profile-dropdown">
          <a href="#/home" onClick={() => setOpen(false)}>
            <House size={18} aria-hidden="true" /> Home
          </a>
          <a href={profileLink(you.id)} onClick={() => setOpen(false)}>
            <UserRound size={18} aria-hidden="true" /> My profile
          </a>
          <button
            onClick={() => {
              setOpen(false);
              void signOut();
            }}
          >
            <LogOut size={18} aria-hidden="true" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}
