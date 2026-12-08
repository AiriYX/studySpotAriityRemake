import { Buddy } from './buddies/Buddy';
import { usePlanner } from '../state/PlannerContext';

export function Brand() {
  const { user } = usePlanner();
  return (
    <a className="brand" href={user ? '#/home' : '#/'}>
      <Buddy number={0} />
      <span>studyspot</span>
    </a>
  );
}
