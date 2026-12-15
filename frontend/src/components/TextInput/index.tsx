import { useId } from 'react';

import type { TextInputProps } from './types';

export const TextInput = ({ label, error, className = '', ...props }: TextInputProps) => {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold text-ink/75">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        className={`rounded-xl bg-white px-4 py-3 text-base font-medium text-ink shadow-[inset_0_1px_2px_rgb(42_35_64/0.06)] ring-1 transition outline-none placeholder:text-ink-muted focus:ring-2 ${
          error ? 'ring-red-400 focus:ring-red-400' : 'ring-ink/12 hover:ring-ink/25 focus:ring-team-a'
        }`}
        {...props}
      />
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
    </div>
  );
};
