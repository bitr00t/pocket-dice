import { useState } from 'react';
import { signed } from '../rules/outcome';
import { usePress } from '../usePress';
import { Minus, Plus } from './icons';

interface NumberFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** Shows a plus sign for positive values. */
  sign?: boolean;
  disabled?: boolean;
}

/** Number with buttons on both sides. Hold a button to run through values, or type. */
export function NumberField(props: NumberFieldProps) {
  const { label, value, min, max, onChange, sign = false, disabled = false } = props;
  const [draft, setDraft] = useState<string | null>(null);

  const step = (delta: number) => onChange(Math.min(max, Math.max(min, value + delta)));
  const minus = usePress({ onTap: () => step(-1), onHold: () => step(-1), repeat: 90 });
  const plus = usePress({ onTap: () => step(1), onHold: () => step(1), repeat: 90 });

  const type = (text: string) => {
    setDraft(text);
    const number = Number(text.replace('−', '-'));
    if (text.trim() !== '' && Number.isInteger(number) && number >= min && number <= max) {
      onChange(number);
    }
  };

  return (
    <div className="field" role="group" aria-label={label}>
      <span className="label">{label}</span>
      <div className="stepper">
        <button type="button" aria-label="Less" disabled={disabled || value <= min} {...minus}>
          <Minus />
        </button>
        <input
          type="text"
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          aria-label={label}
          disabled={disabled}
          value={draft ?? (sign ? signed(value) : value)}
          onFocus={(event) => event.target.select()}
          onChange={(event) => type(event.target.value)}
          onBlur={() => setDraft(null)}
          onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
        />
        <button type="button" aria-label="More" disabled={disabled || value >= max} {...plus}>
          <Plus />
        </button>
      </div>
    </div>
  );
}

export interface Option<T> {
  id: T;
  name: string;
  hint?: string;
}

interface ChoiceProps<T> {
  label: string;
  /** Name of the radio group, unique on the screen. */
  name: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  columns?: number;
  className?: string;
}

export function Choice<T extends string | number>(props: ChoiceProps<T>) {
  const { label, name, options, value, onChange, columns = options.length } = props;
  return (
    <fieldset className={`field ${props.className ?? ''}`}>
      <legend className="label">{label}</legend>
      <div className="options" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {options.map((option) => (
          <label key={option.id}>
            <input
              type="radio"
              name={name}
              checked={option.id === value}
              onChange={() => onChange(option.id)}
            />
            <span>
              {option.name}
              {option.hint && <small>{option.hint}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface ToggleProps {
  label: string;
  name: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** On/off switch that lines up with the other fields. */
export function Toggle({ label, name, checked, onChange }: ToggleProps) {
  return (
    <div className="field">
      <span className="label">{label}</span>
      <label className="toggle">
        <input
          type="checkbox"
          role="switch"
          aria-label={`${label}: ${name}`}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span>{name}</span>
      </label>
    </div>
  );
}
