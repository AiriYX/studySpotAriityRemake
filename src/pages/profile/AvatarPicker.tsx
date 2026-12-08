import { Buddy } from '../../components/buddies/Buddy';
import { AVATARS } from '../../lib/avatars';

type Props = { value: number; onChange: (avatar: number) => void; disabled: boolean };

export const AvatarPicker = ({ value, onChange, disabled }: Props) => (
  <fieldset disabled={disabled}>
    <legend>Choose your orange</legend>
    <div className="avatar-options">
      {AVATARS.map((label, number) => (
        <label className="avatar-option" key={label}>
          <input
            type="radio"
            name="avatar"
            value={number}
            checked={value === number}
            onChange={() => onChange(number)}
          />
          <span>
            <Buddy number={number} />
            <b>{label}</b>
          </span>
        </label>
      ))}
    </div>
  </fieldset>
);
