type Option<T> = { value: T; label: string };
type Props<T> = { label: string; options: Option<T>[]; value: T; onChange: (value: T) => void };

/** A row of buttons where one is always picked. */
export const Switch = <T extends string | number>({
  label,
  options,
  value,
  onChange,
}: Props<T>) => (
  <div className="switch" role="group" aria-label={label}>
    {options.map(option => (
      <button
        key={option.value}
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
      >
        {option.label}
      </button>
    ))}
  </div>
);
