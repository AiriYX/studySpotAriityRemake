import { PlannerLayout } from '../../components/PlannerLayout';
import { toSkyHour } from '../../lib/sky';
import { usePlanner } from '../../state/PlannerContext';
import { FinalPlan } from './FinalPlan';
import { VoteResults } from './VoteResults';

/** Step 3: confirm the winner, then see the final plan under the sky your session will have. */
export function DecidePage() {
  const { plan, sunTimes } = usePlanner();
  const { decided } = plan;
  if (!decided) {
    return (
      <PlannerLayout step="decide">
        <VoteResults />
      </PlannerLayout>
    );
  }
  const skyHour = toSkyHour(decided.hour + 0.5, sunTimes);
  return (
    <PlannerLayout step="decide" skyHour={skyHour}>
      <FinalPlan decided={decided} skyHour={skyHour} />
    </PlannerLayout>
  );
}
