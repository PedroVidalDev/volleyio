import type { SegmentedControlProps } from './types';

/** Single choice as a row of pills (e.g. 2x2 · 3x3 · 4x4). */
export const SegmentedControl = <T extends string | number>({
  label,
  options,
  value,
  onChange,
  disabled = false,
  className = '',
}: SegmentedControlProps<T>) => (
  <div role="radiogroup" aria-label={label} className={`flex gap-1 rounded-2xl bg-ink/6 p-1 ${className}`}>
    {options.map((option) => {
      const selected = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={selected}
          disabled={disabled || option.disabled}
          onClick={() => onChange(option.value)}
          className={`flex-1 cursor-pointer rounded-xl px-3 py-1.5 font-display text-sm font-semibold transition duration-150 disabled:cursor-not-allowed ${
            selected
              ? 'bg-white text-ink shadow-[0_1px_2px_rgb(42_35_64/0.15),0_6px_12px_-6px_rgb(42_35_64/0.4)]'
              : `text-ink-muted enabled:hover:text-ink ${option.disabled ? 'line-through decoration-2' : ''}`
          }`}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);
