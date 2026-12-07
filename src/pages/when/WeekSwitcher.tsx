import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePlanner } from '../../state/PlannerContext';

export function WeekSwitcher() {
  const { choice, choose } = usePlanner();
  const showWeek = (week: number) => choose({ week, time: null });
  return (
    <div className="weeks-nav">
      <button
        className="icon"
        aria-label="Previous week"
        disabled={choice.week === 0}
        onClick={() => showWeek(0)}
      >
        <ChevronLeft size={20} />
      </button>
      <span>{choice.week === 0 ? 'Next 7 days' : 'Week after'}</span>
      <button
        className="icon"
        aria-label="Next week"
        disabled={choice.week === 1}
        onClick={() => showWeek(1)}
      >
        <ChevronRight size={20} />
      </button>
    </div>
  );
}
