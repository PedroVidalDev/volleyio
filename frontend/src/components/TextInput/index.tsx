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
        className={`rounded-xl bg-mist px-4 py-3 text-base font-medium text-ink ring-1 transition outline-none placeholder:text-ink-muted focus:bg-white focus:ring-2 ${
          error ? 'ring-red-500 focus:ring-red-500' : 'ring-ink/20 hover:ring-ink/35 focus:ring-team-a'
        }`}
        {...props}
      />
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
    </div>
  );
};
