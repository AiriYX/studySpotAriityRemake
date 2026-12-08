import { ImportSchedule } from '../../components/import-schedule/ImportSchedule';
import { usePlanner } from '../../state/PlannerContext';

export function ScheduleButtons() {
  const { schedule, forgetSchedule } = usePlanner();
  return (
    <div className="week-buttons">
      {schedule && (
        <button className="text" onClick={forgetSchedule}>
          Remove classes
        </button>
      )}
      <ImportSchedule look="button">
        {schedule ? 'Replace classes' : 'Add your classes'}
      </ImportSchedule>
    </div>
  );
}
