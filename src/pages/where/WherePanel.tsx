import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useState, type ReactNode, type Ref } from 'react';
import { PersonPicker } from '../../components/PersonPicker';
import { usePlanner } from '../../state/PlannerContext';
import { useSession } from '../../state/useSession';

type Props = { ref: Ref<HTMLElement>; isHidden: boolean; children: ReactNode };

/** Floats over the map on big screens and sits below it on phones. Folds away to show more map. */
export function WherePanel({ ref, isHidden, children }: Props) {
  const { plan, isShared } = usePlanner();
  const { hasTime, sessionText } = useSession();
  const [isOpen, setIsOpen] = useState(true);
  const canVoteForOthers = !isShared && plan.people.length > 1;

  return (
    <aside ref={ref} className="panel" hidden={isHidden} aria-label="Places">
      <div className="panel-head">
        <div>
          <h1>Where should you meet?</h1>
          <a href="#/when">{hasTime ? sessionText : 'Pick a time first'}</a>
        </div>
        <button
          className="icon"
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Hide places' : 'Show places'}
          title={isOpen ? 'Hide places' : 'Show places'}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
        </button>
      </div>
      <div className="panel-body" hidden={!isOpen}>
        {children}
      </div>
      <div className="panel-foot" hidden={!isOpen}>
        {canVoteForOthers && (
          <label className="voter">
            Voting as <PersonPicker />
          </label>
        )}
        <a className="btn" href="#/decide">
          See the votes <ArrowRight size={18} />
        </a>
      </div>
    </aside>
  );
}
