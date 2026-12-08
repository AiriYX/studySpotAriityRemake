import { Check } from 'lucide-react';
import { Brand } from './Brand';
import { ProfileMenu } from './ProfileMenu';

const STEPS = [
  { id: 'when', label: 'When' },
  { id: 'where', label: 'Where' },
  { id: 'decide', label: 'Decide' },
] as const;
export type Step = (typeof STEPS)[number]['id'];

export function PlannerHeader({ step }: { step: Step }) {
  const current = STEPS.findIndex(({ id }) => id === step);
  return (
    <header>
      <Brand />
      <nav aria-label="Steps">
        {STEPS.map(({ id, label }, i) => (
          <a
            key={id}
            href={`#/${id}`}
            aria-current={i === current ? 'step' : undefined}
            className={i < current ? 'done' : ''}
          >
            <i>{i < current ? <Check size={15} strokeWidth={3} /> : i + 1}</i>
            {label}
          </a>
        ))}
      </nav>
      <ProfileMenu />
    </header>
  );
}
