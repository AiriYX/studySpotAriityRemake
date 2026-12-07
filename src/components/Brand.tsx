import { Buddy } from './buddies/Buddy';

export function Brand() {
  return (
    <a className="brand" href="#/">
      <Buddy number={0} />
      <span>studyspot</span>
    </a>
  );
}
