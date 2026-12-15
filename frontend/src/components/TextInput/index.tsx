import { useId } from 'react';

import type { TextInputProps } from './types';

export const TextInput = ({ label, error, className = '', ...props }: TextInputProps) => {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="text-xs font-bold tracking-widest text-ink/60 uppercase">
        {label}
      </label>
      <input
        id={id}
        className={`rounded-xl border-[3px] bg-white px-4 py-2.5 text-base font-semibold text-ink outline-none placeholder:text-ink/35 focus:border-team-a ${error ? 'border-red-500' : 'border-ink'}`}
        {...props}
      />
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
    </div>
  );
};
